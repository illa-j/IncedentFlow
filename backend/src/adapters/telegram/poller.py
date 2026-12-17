from __future__ import annotations

import asyncio
import contextlib
import logging
import signal
import time
import uuid
from collections.abc import Awaitable, Callable
from typing import Any

from redis.asyncio import Redis

from adapters.database.database_manager import DatabaseManager
from adapters.database.session import session_scope
from adapters.settings import settings
from adapters.telegram.client import TelegramClient, TelegramNotifyError
from adapters.wiring import build_telegram_bot_service
from ports.services import TelegramBotApiInterface

logger = logging.getLogger(__name__)

SEEN_TTL_SECONDS = 24 * 60 * 60
ALLOWED_UPDATES = ["message", "callback_query", "pre_checkout_query"]

_RELEASE_LOCK_SCRIPT = """
if redis.call('get', KEYS[1]) == ARGV[1] then
    return redis.call('del', KEYS[1])
end
return 0
"""

_RENEW_LOCK_SCRIPT = """
if redis.call('get', KEYS[1]) == ARGV[1] then
    return redis.call('pexpire', KEYS[1], ARGV[2])
end
return 0
"""

UpdateHandler = Callable[[dict[str, Any]], Awaitable[None]]


class TelegramBotPoller:
    """Long-polling consumer for Telegram bot updates.

    Outgoing incident alerts are sent independently by the ARQ worker through
    ``sendMessage``. This poller only receives user commands and inline-button
    callbacks through ``getUpdates`` and never needs a public webhook.
    """

    def __init__(
        self,
        *,
        api: TelegramBotApiInterface,
        redis: Redis,
        update_handler: UpdateHandler | None = None,
        poll_timeout_seconds: int = 25,
        lock_ttl_seconds: int = 30,
        heartbeat_ttl_seconds: int = 60,
        initial_backoff_seconds: float = 1.0,
        max_backoff_seconds: float = 30.0,
        instance_id: str | None = None,
        key_prefix: str = "incidentflow:telegram",
    ) -> None:
        self.api = api
        self.redis = redis
        self.update_handler = update_handler
        self.poll_timeout_seconds = poll_timeout_seconds
        self.lock_ttl_seconds = lock_ttl_seconds
        self.heartbeat_ttl_seconds = heartbeat_ttl_seconds
        self.initial_backoff_seconds = initial_backoff_seconds
        self.max_backoff_seconds = max_backoff_seconds
        self.instance_id = instance_id or uuid.uuid4().hex
        prefix = key_prefix.rstrip(":")
        self.lock_key = f"{prefix}:poll-lock"
        self.offset_key = f"{prefix}:update-offset"
        self.heartbeat_key = f"{prefix}:poller-heartbeat"
        self.seen_key_prefix = f"{prefix}:seen:"

    async def run(self, stop_event: asyncio.Event | None = None) -> None:
        stop = stop_event or asyncio.Event()
        while not stop.is_set():
            acquired = await self.redis.set(
                self.lock_key,
                self.instance_id,
                nx=True,
                px=self.lock_ttl_seconds * 1000,
            )
            if not acquired:
                logger.info("Telegram poller lock is held by another instance")
                await self._sleep_or_stop(
                    min(5.0, float(self.lock_ttl_seconds)), stop, None
                )
                continue

            logger.info(
                "Telegram poller lock acquired: instance=%s", self.instance_id
            )
            lock_lost = asyncio.Event()
            renewal_task = asyncio.create_task(
                self._renew_lock_loop(stop, lock_lost)
            )
            heartbeat_task = asyncio.create_task(
                self._heartbeat_loop(stop, lock_lost)
            )
            try:
                await self._poll_loop(stop, lock_lost)
            finally:
                await self._cancel_task(renewal_task)
                await self._cancel_task(heartbeat_task)
                await self._release_lock()
                logger.info("Telegram poller lock released")
            if not stop.is_set():
                await self._sleep_or_stop(1.0, stop, None)

    async def _poll_loop(
        self, stop: asyncio.Event, lock_lost: asyncio.Event
    ) -> None:
        backoff = self.initial_backoff_seconds
        while not stop.is_set() and not lock_lost.is_set():
            offset = await self._read_offset()
            try:
                updates = await self._fetch_updates(offset, stop, lock_lost)
            except TelegramNotifyError as exc:
                if exc.status_code == 409:
                    logger.warning(
                        "Telegram getUpdates conflict (409): a webhook is still "
                        "configured or another poller is running. Remove it with "
                        "python -m adapters.telegram.setup_bot --delete-webhook"
                    )
                elif exc.retryable:
                    logger.warning(
                        "Telegram getUpdates failed (%s); retrying in %.1fs",
                        exc,
                        backoff,
                    )
                else:
                    logger.error("Telegram getUpdates rejected: %s", exc)
                await self._sleep_or_stop(backoff, stop, lock_lost)
                backoff = min(self.max_backoff_seconds, backoff * 2)
                continue
            except Exception:
                logger.exception("Unexpected Telegram polling error")
                await self._sleep_or_stop(backoff, stop, lock_lost)
                backoff = min(self.max_backoff_seconds, backoff * 2)
                continue

            if updates is None:
                break
            backoff = self.initial_backoff_seconds
            if updates:
                processed = await self._process_updates(
                    updates, stop, lock_lost
                )
                if not processed:
                    await self._sleep_or_stop(
                        self.initial_backoff_seconds, stop, lock_lost
                    )

    async def _fetch_updates(
        self,
        offset: int,
        stop: asyncio.Event,
        lock_lost: asyncio.Event,
    ) -> list[dict[str, Any]] | None:
        stop_task = asyncio.create_task(stop.wait())
        lost_task = asyncio.create_task(lock_lost.wait())
        updates_task = asyncio.create_task(
            self.api.get_updates(
                offset, self.poll_timeout_seconds, ALLOWED_UPDATES
            )
        )
        try:
            done, _ = await asyncio.wait(
                {updates_task, stop_task, lost_task},
                return_when=asyncio.FIRST_COMPLETED,
            )
            if updates_task in done:
                return updates_task.result()
            return None
        finally:
            for task in (updates_task, stop_task, lost_task):
                if not task.done():
                    task.cancel()
            for task in (stop_task, lost_task):
                with contextlib.suppress(asyncio.CancelledError):
                    await task
            if updates_task.cancelled():
                with contextlib.suppress(asyncio.CancelledError):
                    await updates_task

    async def _process_updates(
        self,
        updates: list[dict[str, Any]],
        stop: asyncio.Event,
        lock_lost: asyncio.Event,
    ) -> bool:
        next_offset = await self._read_offset()
        for update in updates:
            if stop.is_set() or lock_lost.is_set():
                return True
            update_id = update.get("update_id")
            if not isinstance(update_id, int) or isinstance(update_id, bool):
                logger.debug("Skipping Telegram update without update_id")
                continue
            if update_id < next_offset:
                continue

            seen_key = f"{self.seen_key_prefix}{update_id}"
            if await self.redis.exists(seen_key):
                next_offset = update_id + 1
                await self._save_offset(next_offset)
                continue

            try:
                await self._dispatch_update(update)
            except TelegramNotifyError as exc:
                if exc.retryable:
                    logger.warning(
                        "Retryable Telegram error while processing update %s: %s",
                        update_id,
                        exc,
                    )
                    return False
                logger.error(
                    "Non-retryable Telegram error while processing update %s: %s",
                    update_id,
                    exc,
                )
            except Exception:
                logger.exception(
                    "Failed to process Telegram update %s", update_id
                )
                return False

            await self.redis.set(
                seen_key, str(int(time.time())), ex=SEEN_TTL_SECONDS
            )
            next_offset = update_id + 1
            await self._save_offset(next_offset)
        return True

    async def _dispatch_update(self, update: dict[str, Any]) -> None:
        if self.update_handler is not None:
            await self.update_handler(update)
            return
        async with session_scope() as db:
            service = build_telegram_bot_service(
                DatabaseManager(db), telegram_api=self.api
            )
            await service.handle_update(update)

    async def _read_offset(self) -> int:
        raw = await self.redis.get(self.offset_key)
        if raw is None:
            return 0
        try:
            return int(raw)
        except (TypeError, ValueError):
            logger.warning(
                "Invalid Telegram poller offset %r; resetting to 0", raw
            )
            return 0

    async def _save_offset(self, offset: int) -> None:
        await self.redis.set(self.offset_key, str(offset))

    async def _renew_lock_loop(
        self, stop: asyncio.Event, lock_lost: asyncio.Event
    ) -> None:
        interval = max(1.0, self.lock_ttl_seconds / 3)
        while not stop.is_set() and not lock_lost.is_set():
            await self._sleep_or_stop(interval, stop, lock_lost)
            if stop.is_set() or lock_lost.is_set():
                return
            try:
                renewed = await self.redis.eval(
                    _RENEW_LOCK_SCRIPT,
                    1,
                    self.lock_key,
                    self.instance_id,
                    self.lock_ttl_seconds * 1000,
                )
            except Exception:
                logger.warning(
                    "Failed to renew Telegram poller lock", exc_info=True
                )
                continue
            if not renewed:
                logger.warning("Telegram poller lock was lost")
                lock_lost.set()
                return

    async def _heartbeat_loop(
        self, stop: asyncio.Event, lock_lost: asyncio.Event
    ) -> None:
        interval = min(
            15.0, max(1.0, float(self.heartbeat_ttl_seconds) / 2)
        )
        while not stop.is_set() and not lock_lost.is_set():
            try:
                await self.redis.set(
                    self.heartbeat_key,
                    str(time.time()),
                    ex=self.heartbeat_ttl_seconds,
                )
            except Exception:
                logger.warning(
                    "Failed to update Telegram poller heartbeat",
                    exc_info=True,
                )
            await self._sleep_or_stop(interval, stop, lock_lost)

    async def _release_lock(self) -> None:
        with contextlib.suppress(Exception):
            await self.redis.eval(
                _RELEASE_LOCK_SCRIPT,
                1,
                self.lock_key,
                self.instance_id,
            )

    @staticmethod
    async def _cancel_task(task: asyncio.Task[Any]) -> None:
        if not task.done():
            task.cancel()
        with contextlib.suppress(asyncio.CancelledError, Exception):
            await task

    @staticmethod
    async def _sleep_or_stop(
        seconds: float,
        stop: asyncio.Event,
        lock_lost: asyncio.Event | None,
    ) -> None:
        if seconds <= 0 or stop.is_set():
            return
        if lock_lost is not None and lock_lost.is_set():
            return
        waiters = [asyncio.create_task(stop.wait())]
        if lock_lost is not None:
            waiters.append(asyncio.create_task(lock_lost.wait()))
        try:
            await asyncio.wait(
                waiters,
                timeout=seconds,
                return_when=asyncio.FIRST_COMPLETED,
            )
        finally:
            for task in waiters:
                if not task.done():
                    task.cancel()
            for task in waiters:
                with contextlib.suppress(asyncio.CancelledError):
                    await task


async def run_poller() -> None:
    stop_event = asyncio.Event()
    loop = asyncio.get_running_loop()
    for signal_name in (signal.SIGINT, signal.SIGTERM):
        with contextlib.suppress(NotImplementedError, RuntimeError):
            loop.add_signal_handler(signal_name, stop_event.set)

    redis = Redis.from_url(
        settings.WORKER_SETTINGS.ARQ_REDIS_URL,
        decode_responses=True,
        socket_timeout=5.0,
        socket_connect_timeout=5.0,
        health_check_interval=30,
    )
    telegram = settings.TELEGRAM_SETTINGS
    poller = TelegramBotPoller(
        api=TelegramClient(),
        redis=redis,
        poll_timeout_seconds=telegram.TELEGRAM_POLL_TIMEOUT_SECONDS,
        lock_ttl_seconds=telegram.TELEGRAM_POLL_LOCK_TTL_SECONDS,
        heartbeat_ttl_seconds=telegram.TELEGRAM_POLL_HEARTBEAT_TTL_SECONDS,
    )
    try:
        await poller.run(stop_event)
    finally:
        with contextlib.suppress(Exception):
            await redis.aclose()


def main() -> None:
    logging.basicConfig(
        level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
    try:
        asyncio.run(run_poller())
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
