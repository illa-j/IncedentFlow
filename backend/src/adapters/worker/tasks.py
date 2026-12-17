from __future__ import annotations

import logging
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

from arq import Retry

from adapters.database.database_manager import DatabaseManager
from adapters.database.repositories import (
    MonitorCheckRepository,
    MonitorStatsRepository,
    TelegramLinkTokenRepository,
)
from adapters.database.session import session_scope
from adapters.database.token_cleanup import (
    cleanup_expired_refresh_tokens as cleanup_refresh_tokens,
)
from adapters.settings import settings
from adapters.telegram import TelegramNotifyError
from adapters.wiring import (
    build_monitor_scheduler,
    build_notification_service,
    build_probe_service,
)

logger = logging.getLogger(__name__)

MAX_ALERT_TRIES = 5


async def dispatch_due_checks(ctx: dict[str, Any] | None = None) -> list[dict[str, str]]:
    now = datetime.now(UTC)
    async with session_scope() as db:
        scheduler = build_monitor_scheduler(DatabaseManager(db))
        claimed = await scheduler.claim_due(
            now, settings.WORKER_SETTINGS.MONITOR_DISPATCH_BATCH_SIZE
        )

    redis = ctx.get("redis") if ctx else None
    dispatched: list[dict[str, str]] = []
    for item in claimed:
        due_iso = item.due_at.isoformat()
        job_id = f"probe:{item.monitor_id}:{due_iso}"
        if redis is not None:
            await redis.enqueue_job(
                "probe_monitor",
                str(item.monitor_id),
                due_iso,
                _job_id=job_id,
            )
        dispatched.append({"monitor_id": str(item.monitor_id), "due_at": due_iso})
    return dispatched


async def probe_monitor(
    ctx: dict[str, Any] | None,
    monitor_id: str,
    scheduled_at: str | None = None,
) -> dict[str, Any]:
    async with session_scope() as db:
        service = build_probe_service(
            DatabaseManager(db),
            region=settings.WORKER_SETTINGS.WORKER_REGION,
        )
        outcome = await service.probe_monitor(UUID(str(monitor_id)))

    redis = ctx.get("redis") if ctx else None
    if redis is not None:
        if outcome.opened_incident_id is not None:
            await redis.enqueue_job(
                "send_incident_alert",
                str(outcome.opened_incident_id),
                "opened",
                _job_id=f"alert:{outcome.opened_incident_id}:opened",
            )
        if outcome.resolved_incident_id is not None:
            await redis.enqueue_job(
                "send_incident_alert",
                str(outcome.resolved_incident_id),
                "resolved",
                _job_id=f"alert:{outcome.resolved_incident_id}:resolved",
            )

    return {
        "monitor_id": str(outcome.monitor_id),
        "status": str(outcome.monitor_status),
        "skipped": outcome.skipped,
        "scheduled_at": scheduled_at,
        "opened_incident_id": (
            str(outcome.opened_incident_id)
            if outcome.opened_incident_id is not None
            else None
        ),
        "resolved_incident_id": (
            str(outcome.resolved_incident_id)
            if outcome.resolved_incident_id is not None
            else None
        ),
    }


async def send_incident_alert(
    ctx: dict[str, Any] | None,
    incident_id: str,
    event: str,
    update_id: str | None = None,
) -> str:
    attempt = int(ctx.get("job_try", 1)) if ctx else 1
    try:
        async with session_scope() as db:
            service = build_notification_service(DatabaseManager(db))
            return await service.send_incident_alert(
                UUID(str(incident_id)),
                event,
                update_id=UUID(str(update_id)) if update_id else None,
            )
    except TelegramNotifyError as exc:
        if exc.retryable and attempt < MAX_ALERT_TRIES:
            defer = exc.retry_after or min(60, 2**attempt)
            raise Retry(defer=defer) from exc
        raise


async def cleanup_expired_telegram_link_tokens(
    ctx: dict[str, Any] | None = None,
) -> dict[str, int]:
    async with session_scope() as db:
        deleted = await TelegramLinkTokenRepository(
            DatabaseManager(db)
        ).delete_expired(datetime.now(UTC))
    if deleted:
        logger.info("Expired Telegram link tokens removed: %s", deleted)
    return {"tokens": deleted}


async def cleanup_expired_refresh_tokens(
    ctx: dict[str, Any] | None = None,
) -> dict[str, int]:
    async with session_scope() as db:
        users, admins = await cleanup_refresh_tokens(db)
    if users or admins:
        logger.info(
            "Expired refresh tokens removed: users=%s admins=%s",
            users,
            admins,
        )
    return {"users": users, "admins": admins}


async def rollup_and_cleanup_checks(
    ctx: dict[str, Any] | None = None,
) -> dict[str, int]:
    now = datetime.now(UTC)
    worker_settings = settings.WORKER_SETTINGS
    raw_cutoff = now - timedelta(
        days=worker_settings.MONITOR_RAW_RETENTION_DAYS
    )
    hourly_cutoff = now - timedelta(
        days=worker_settings.MONITOR_HOURLY_RETENTION_DAYS
    )
    async with session_scope() as db:
        manager = DatabaseManager(db)
        checks_deleted = await MonitorCheckRepository(
            manager
        ).delete_older_than(raw_cutoff)
        stats_deleted = await MonitorStatsRepository(
            manager
        ).delete_older_than(hourly_cutoff)
    if checks_deleted or stats_deleted:
        logger.info(
            "Monitor history cleaned: checks=%s hourly_stats=%s",
            checks_deleted,
            stats_deleted,
        )
    return {"checks": checks_deleted, "stats": stats_deleted}
