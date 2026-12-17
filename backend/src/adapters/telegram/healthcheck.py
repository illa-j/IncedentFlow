from __future__ import annotations

import sys
import time

import redis

from adapters.settings import settings

HEARTBEAT_KEY = "incidentflow:telegram:poller-heartbeat"


def main() -> int:
    client = redis.Redis.from_url(
        settings.WORKER_SETTINGS.ARQ_REDIS_URL,
        decode_responses=True,
        socket_timeout=3,
        socket_connect_timeout=3,
    )
    try:
        raw = client.get(HEARTBEAT_KEY)
    except Exception as exc:  # pragma: no cover - depends on Redis availability
        print(f"Telegram poller healthcheck failed: {exc}", file=sys.stderr)
        return 1
    finally:
        client.close()

    if raw is None:
        print("Telegram poller heartbeat is missing", file=sys.stderr)
        return 1
    try:
        age = time.time() - float(raw)
    except (TypeError, ValueError):
        print("Telegram poller heartbeat is invalid", file=sys.stderr)
        return 1
    max_age = (
        settings.TELEGRAM_SETTINGS.TELEGRAM_POLL_HEARTBEAT_TTL_SECONDS + 10
    )
    if age > max_age:
        print(
            f"Telegram poller heartbeat is stale ({age:.0f}s > {max_age}s)",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
