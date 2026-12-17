"""Run the ARQ worker and Telegram poller in one container.

Local Docker Compose still runs them as separate services. On Railway's Free
plan a project is limited to five resources (PostgreSQL, Redis and three
application services), so the single ``worker`` service runs both non-web
processes under this small supervisor, restarting either one if it exits.
"""

from __future__ import annotations

import logging
import shutil
import signal
import subprocess
import sys
import time
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ManagedProcess:
    name: str
    argv: tuple[str, ...]


def default_processes() -> tuple[ManagedProcess, ...]:
    arq_binary = shutil.which("arq") or str(Path(sys.executable).with_name("arq"))
    return (
        ManagedProcess(
            "worker",
            (arq_binary, "adapters.worker.main.WorkerSettings"),
        ),
        ManagedProcess(
            "bot",
            (sys.executable, "-m", "adapters.telegram.poller"),
        ),
    )


def run(
    processes: Sequence[ManagedProcess],
    *,
    shutdown_grace_seconds: float = 15.0,
) -> int:
    stopping = False

    def handle_signal(signum: int, _frame: object) -> None:
        nonlocal stopping
        stopping = True

    try:
        signal.signal(signal.SIGTERM, handle_signal)
        signal.signal(signal.SIGINT, handle_signal)
    except ValueError:
        # Signal handlers can only be installed from the main thread (tests).
        pass

    children: dict[str, subprocess.Popen[bytes]] = {}

    def spawn(process: ManagedProcess) -> subprocess.Popen[bytes]:
        logger.info("Starting %s: %s", process.name, " ".join(process.argv))
        return subprocess.Popen(process.argv)

    try:
        for process in processes:
            children[process.name] = spawn(process)

        restart_at: dict[str, float] = {}
        while not stopping:
            now = time.monotonic()
            for process in processes:
                child = children.get(process.name)
                if child is None:
                    if now >= restart_at.get(process.name, 0.0):
                        children[process.name] = spawn(process)
                    continue
                code = child.poll()
                if code is not None:
                    logger.warning(
                        "%s exited with code %s; restarting",
                        process.name,
                        code,
                    )
                    children.pop(process.name, None)
                    restart_at[process.name] = now + 1.0
            time.sleep(0.25)
    finally:
        for child in children.values():
            if child.poll() is None:
                child.terminate()
        deadline = time.monotonic() + shutdown_grace_seconds
        for name, child in children.items():
            timeout = max(0.0, deadline - time.monotonic())
            try:
                child.wait(timeout=timeout)
            except subprocess.TimeoutExpired:
                logger.warning("Killing %s after graceful shutdown timeout", name)
                child.kill()
                child.wait(timeout=5.0)
    return 0


def main() -> int:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    return run(default_processes())


if __name__ == "__main__":
    raise SystemExit(main())
