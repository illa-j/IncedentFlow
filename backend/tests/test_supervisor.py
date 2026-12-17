import os
import subprocess
import sys
import time
from pathlib import Path

from adapters.supervisor import default_processes


def test_default_processes_cover_worker_and_bot():
    processes = default_processes()

    assert [process.name for process in processes] == ["worker", "bot"]
    assert "adapters.worker.main.WorkerSettings" in processes[0].argv
    assert "adapters.telegram.poller" in processes[1].argv


def test_run_stops_children_on_sigterm():
    script = """
from adapters.supervisor import ManagedProcess, run
import sys

child = ManagedProcess("sleeper", (sys.executable, "-c", "import time; time.sleep(60)"))
raise SystemExit(run((child,), shutdown_grace_seconds=2.0))
"""
    env = os.environ.copy()
    env["PYTHONPATH"] = str(Path(__file__).resolve().parents[1] / "src")
    supervisor = subprocess.Popen(
        [sys.executable, "-c", script],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        time.sleep(0.4)
        supervisor.terminate()
        assert supervisor.wait(timeout=10) == 0
    finally:
        if supervisor.poll() is None:
            supervisor.kill()
            supervisor.wait(timeout=5)
