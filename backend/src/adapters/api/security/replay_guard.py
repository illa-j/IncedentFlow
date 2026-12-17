"""One-shot claims for signed Telegram payloads.

Telegram signatures stay valid for up to an hour. The claim is stored in Redis
when configured, so every worker sees the same replay protection. Without
Redis, local development uses an in-process fallback.
"""

import asyncio
import time

from redis.exceptions import RedisError

from adapters.api.security.shared_state import (
    get_redis,
    redis_fail_open,
    state_key,
)

DEFAULT_TTL_SECONDS = 3600 + 60


class ReplayGuard:
    def __init__(self, ttl_seconds: int = DEFAULT_TTL_SECONDS) -> None:
        self._ttl_seconds = ttl_seconds
        self._seen: dict[str, float] = {}
        self._lock = asyncio.Lock()

    async def claim(self, name: str) -> bool:
        client = get_redis()
        if client is not None:
            try:
                claimed = await client.set(
                    state_key(f"telegram:{name}"),
                    "1",
                    nx=True,
                    ex=self._ttl_seconds,
                )
                return bool(claimed)
            except RedisError:
                if not redis_fail_open():
                    raise
        return await self._claim_memory(name)

    async def _claim_memory(self, name: str) -> bool:
        now = time.monotonic()
        async with self._lock:
            self._purge(now)
            if name in self._seen:
                return False
            self._seen[name] = now + self._ttl_seconds
            return True

    def _purge(self, now: float) -> None:
        expired = [key for key, expires_at in self._seen.items() if expires_at <= now]
        for key in expired:
            self._seen.pop(key, None)


# Kept as an alias for existing imports.
InMemoryReplayGuard = ReplayGuard
