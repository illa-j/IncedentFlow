from __future__ import annotations

import asyncio
import logging
from contextlib import suppress
from datetime import UTC, datetime

from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession

from adapters.database.models import (
    AdminRefreshTokenModel,
    UserRefreshTokenModel,
)
from adapters.database.session import session_scope

logger = logging.getLogger(__name__)


async def cleanup_expired_refresh_tokens(
    db: AsyncSession, *, now: datetime | None = None
) -> tuple[int, int]:
    """Delete expired user/admin refresh sessions and return their counts.

    This is intentionally a tiny periodic task inside the API process rather
    than an ARQ worker: one indexed DELETE every few hours does not justify a
    permanent extra container on a 1 CPU / 2 GB VPS.
    """
    cutoff = now or datetime.now(UTC)
    user_result = await db.execute(
        delete(UserRefreshTokenModel).where(
            UserRefreshTokenModel.expires_at <= cutoff
        )
    )
    admin_result = await db.execute(
        delete(AdminRefreshTokenModel).where(
            AdminRefreshTokenModel.expires_at <= cutoff
        )
    )
    return (
        int(user_result.rowcount or 0),
        int(admin_result.rowcount or 0),
    )


async def run_refresh_token_cleanup(
    stop_event: asyncio.Event, *, interval_seconds: int
) -> None:
    """Run cleanup immediately and then at a fixed interval."""
    while not stop_event.is_set():
        try:
            async with session_scope() as db:
                users, admins = await cleanup_expired_refresh_tokens(db)
            if users or admins:
                logger.info(
                    "Expired refresh tokens removed: users=%s admins=%s",
                    users,
                    admins,
                )
        except Exception:
            logger.exception("Refresh-token cleanup failed")

        try:
            await asyncio.wait_for(
                stop_event.wait(), timeout=interval_seconds
            )
        except TimeoutError:
            continue


async def stop_refresh_token_cleanup(
    task: asyncio.Task[None] | None, stop_event: asyncio.Event
) -> None:
    if task is None:
        return
    stop_event.set()
    task.cancel()
    with suppress(asyncio.CancelledError):
        await task
