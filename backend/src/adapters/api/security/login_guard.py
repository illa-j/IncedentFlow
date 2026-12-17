"""Admin login lockout.

Uses Redis when ``SECURITY_REDIS_URL`` is configured so all workers share the
failure counter. Without Redis it falls back to per-process state for local
development. ``SECURITY_REDIS_FAIL_OPEN`` controls whether a Redis outage
falls back to memory or fails the login request.
"""

import asyncio

from redis.exceptions import RedisError

from adapters.api.security.shared_state import (
    get_redis,
    redis_fail_open,
    state_key,
)
from adapters.settings import settings

# username -> (failure count, first failure monotonic timestamp)
_failures: dict[str, tuple[int, float]] = {}
_lock = asyncio.Lock()


def _key(username: str) -> str:
    return username.strip().lower()


def _redis_key(username: str) -> str:
    return state_key(f"login:{_key(username)}")


def _now() -> float:
    return asyncio.get_running_loop().time()


def _window() -> int:
    return settings.LOGIN_GUARD_SETTINGS.LOGIN_WINDOW_SECONDS


def _max_failures() -> int:
    return settings.LOGIN_GUARD_SETTINGS.LOGIN_MAX_FAILURES


async def _is_locked_memory(key: str) -> bool:
    async with _lock:
        entry = _failures.get(key)
        if entry is None:
            return False
        count, first_at = entry
        if _now() - first_at > _window():
            _failures.pop(key, None)
            return False
        return count >= _max_failures()


async def is_locked(username: str) -> bool:
    key = _key(username)
    client = get_redis()
    if client is not None:
        try:
            count = int(await client.get(_redis_key(username)) or 0)
            return count >= _max_failures()
        except RedisError:
            if not redis_fail_open():
                raise
    return await _is_locked_memory(key)


async def record_failure(username: str) -> None:
    client = get_redis()
    if client is not None:
        try:
            redis_key = _redis_key(username)
            await client.incr(redis_key)
            await client.expire(redis_key, _window())
            return
        except RedisError:
            if not redis_fail_open():
                raise

    key = _key(username)
    async with _lock:
        now = _now()
        entry = _failures.get(key)
        if entry is None or now - entry[1] > _window():
            _failures[key] = (1, now)
        else:
            _failures[key] = (entry[0] + 1, entry[1])


async def clear_failures(username: str) -> None:
    client = get_redis()
    if client is not None:
        try:
            await client.delete(_redis_key(username))
        except RedisError:
            if not redis_fail_open():
                raise
    async with _lock:
        _failures.pop(_key(username), None)
