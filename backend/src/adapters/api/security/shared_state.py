"""Shared Redis state for security features that must survive a restart.

The guard library keeps rate limits and IP bans in Redis when configured.
Login lockout and Telegram replay protection need the same shared state so a
multi-worker setup cannot bypass them by hitting another worker.
"""

from __future__ import annotations

from redis.asyncio import Redis
from redis.exceptions import RedisError

from adapters.settings import settings

_client: Redis | None = None


def get_redis() -> Redis | None:
    """Return a lazily-created Redis client, or None for single-process dev."""
    global _client
    url = settings.SECURITY_SETTINGS.SECURITY_REDIS_URL.strip()
    if not url:
        return None
    if _client is None:
        _client = Redis.from_url(
            url,
            decode_responses=True,
            socket_timeout=2.0,
            socket_connect_timeout=2.0,
            health_check_interval=30,
        )
    return _client


def redis_fail_open() -> bool:
    return settings.SECURITY_SETTINGS.SECURITY_REDIS_FAIL_OPEN


def state_key(suffix: str) -> str:
    prefix = settings.SECURITY_SETTINGS.SECURITY_REDIS_PREFIX.strip(
    ) or "incidentflow:guard"
    return f"{prefix}:{suffix}"


async def close_redis() -> None:
    global _client
    if _client is None:
        return
    client = _client
    _client = None
    try:
        await client.aclose()
    except RedisError:
        # A failed close must not stop application shutdown.
        pass
