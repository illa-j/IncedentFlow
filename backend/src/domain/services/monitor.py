import uuid
from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING

from domain.entities.monitor import (
    Monitor,
    MonitorCheck,
    MonitorStatsPoint,
    MonitorStatsRange,
    MonitorView,
)
from domain.enums import MonitorStatus
from domain.exceptions import MonitorNotFoundError, ValidationError
from domain.services.monitor_views import load_monitor_views
from domain.validators import UrlValidator
from ports.repositories import (
    MonitorCheckRepositoryInterface,
    MonitorRepositoryInterface,
    MonitorStatsRepositoryInterface,
)
from ports.services import MonitorServiceInterface

if TYPE_CHECKING:
    from domain.services.billing import BillingService

RANGE_DELTAS: dict[str, timedelta] = {
    "1h": timedelta(hours=1),
    "24h": timedelta(hours=24),
    "7d": timedelta(days=7),
    "30d": timedelta(days=30),
}

UPDATE_FIELDS = frozenset(
    {
        "name",
        "url",
        "expected_status",
        "interval_seconds",
        "timeout_seconds",
        "is_active",
        "failure_threshold",
    }
)


class MonitorService(MonitorServiceInterface):
    def __init__(
        self,
        monitor_repo: MonitorRepositoryInterface,
        check_repo: MonitorCheckRepositoryInterface,
        stats_repo: MonitorStatsRepositoryInterface,
        url_validator: UrlValidator,
        billing_service: BillingService | None = None,
    ) -> None:
        self.monitor_repo = monitor_repo
        self.check_repo = check_repo
        self.stats_repo = stats_repo
        self.url_validator = url_validator
        self.billing_service = billing_service

    async def list_monitors(
        self,
        user_id: uuid.UUID,
        *,
        status: MonitorStatus | None = None,
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[MonitorView]:
        monitors = await self.monitor_repo.list_by_user(
            user_id,
            status=status,
            search=search,
            skip=skip,
            limit=limit,
        )
        return await load_monitor_views(monitors, self.stats_repo)

    async def create_monitor(
        self, user_id: uuid.UUID, **fields: object
    ) -> Monitor:
        name = str(fields.get("name", "")).strip()
        if not name:
            raise ValidationError("name", "Name cannot be empty.")
        if len(name) > 120:
            raise ValidationError("name", "Name must not exceed 120 characters.")

        url = str(fields.get("url", "")).strip()
        await self.url_validator.validate(url)
        if self.billing_service is not None:
            await self.billing_service.ensure_can_create_monitor(user_id)

        now = datetime.now(UTC)
        monitor = Monitor(
            id=uuid.uuid7(),
            user_id=user_id,
            name=name,
            url=url,
            method="GET",
            expected_status=int(fields.get("expected_status", 200)),
            interval_seconds=int(fields.get("interval_seconds", 60)),
            timeout_seconds=int(fields.get("timeout_seconds", 10)),
            is_active=True,
            status=MonitorStatus.pending,
            consecutive_failures=0,
            failure_threshold=int(fields.get("failure_threshold", 2)),
            last_status_code=None,
            last_latency_ms=None,
            last_error=None,
            last_checked_at=None,
            next_check_at=now,
        )
        return await self.monitor_repo.create(monitor)

    async def get_monitor(
        self, user_id: uuid.UUID, monitor_id: uuid.UUID
    ) -> Monitor:
        monitor = await self.monitor_repo.find_by_user_and_id(
            user_id, monitor_id
        )
        if monitor is None:
            raise MonitorNotFoundError
        return monitor

    async def get_monitor_view(
        self, user_id: uuid.UUID, monitor_id: uuid.UUID
    ) -> MonitorView:
        monitor = await self.get_monitor(user_id, monitor_id)
        views = await load_monitor_views([monitor], self.stats_repo)
        return views[0]

    async def update_monitor(
        self, user_id: uuid.UUID, monitor_id: uuid.UUID, **fields: object
    ) -> Monitor:
        monitor = await self.get_monitor(user_id, monitor_id)
        changes: dict[str, object] = {}
        for key, value in fields.items():
            if key not in UPDATE_FIELDS:
                continue
            if value is None:
                continue
            changes[key] = value

        if not changes:
            return monitor

        now = datetime.now(UTC)
        if "name" in changes:
            name = str(changes["name"]).strip()
            if not name:
                raise ValidationError("name", "Name cannot be empty.")
            if len(name) > 120:
                raise ValidationError(
                    "name", "Name must not exceed 120 characters."
                )
            changes["name"] = name

        if "url" in changes:
            url = str(changes["url"]).strip()
            await self.url_validator.validate(url)
            changes["url"] = url
            if url != monitor.url:
                changes["next_check_at"] = now

        if "interval_seconds" in changes:
            interval = int(changes["interval_seconds"])
            if interval < 30 or interval > 86400:
                raise ValidationError(
                    "interval_seconds",
                    "Interval must be between 30 and 86400 seconds.",
                )
            anchor = monitor.last_checked_at or now
            next_check = anchor + timedelta(seconds=interval)
            if next_check < now:
                next_check = now
            changes["next_check_at"] = next_check

        if "is_active" in changes and bool(changes["is_active"]) and not monitor.is_active:
            changes["next_check_at"] = now

        updated = await self.monitor_repo.update_by_id(monitor_id, **changes)
        if updated is None:
            raise MonitorNotFoundError
        return updated

    async def delete_monitor(
        self, user_id: uuid.UUID, monitor_id: uuid.UUID
    ) -> None:
        await self.get_monitor(user_id, monitor_id)
        deleted = await self.monitor_repo.delete_by_id(monitor_id)
        if not deleted:
            raise MonitorNotFoundError

    async def request_check(
        self, user_id: uuid.UUID, monitor_id: uuid.UUID
    ) -> Monitor:
        await self.get_monitor(user_id, monitor_id)
        now = datetime.now(UTC)
        updated = await self.monitor_repo.update_by_id(
            monitor_id, next_check_at=now
        )
        if updated is None:
            raise MonitorNotFoundError
        return updated

    async def list_checks(
        self,
        user_id: uuid.UUID,
        monitor_id: uuid.UUID,
        *,
        range_key: str,
        limit: int,
    ) -> list[MonitorCheck]:
        await self.get_monitor(user_id, monitor_id)
        delta = RANGE_DELTAS.get(range_key)
        if delta is None:
            raise ValidationError("range", "Unsupported time range.")
        if limit < 1 or limit > 1000:
            raise ValidationError("limit", "Limit must be between 1 and 1000.")
        since = datetime.now(UTC) - delta
        return await self.check_repo.list_by_monitor(
            monitor_id, since=since, limit=limit
        )

    async def get_stats(
        self,
        user_id: uuid.UUID,
        monitor_id: uuid.UUID,
        *,
        range_key: str,
    ) -> MonitorStatsRange:
        await self.get_monitor(user_id, monitor_id)
        delta = RANGE_DELTAS.get(range_key)
        if delta is None:
            raise ValidationError("range", "Unsupported time range.")

        now = datetime.now(UTC)
        start = now - delta
        end = now + timedelta(hours=1)
        hourly = await self.stats_repo.list_range(monitor_id, start, end)

        total = sum(row.total_checks for row in hourly)
        successful = sum(row.successful_checks for row in hourly)
        uptime = round(successful / total * 100, 2) if total > 0 else None

        latency_total = sum(
            row.total_checks
            for row in hourly
            if row.avg_latency_ms is not None
        )
        avg_latency = (
            round(
                sum(
                    (row.avg_latency_ms or 0) * row.total_checks
                    for row in hourly
                    if row.avg_latency_ms is not None
                )
                / latency_total
            )
            if latency_total > 0
            else None
        )

        points = [
            MonitorStatsPoint(
                bucket_start=row.bucket_start,
                total_checks=row.total_checks,
                successful_checks=row.successful_checks,
                avg_latency_ms=row.avg_latency_ms,
                min_latency_ms=row.min_latency_ms,
                max_latency_ms=row.max_latency_ms,
            )
            for row in hourly
        ]
        return MonitorStatsRange(
            monitor_id=monitor_id,
            range=range_key,
            uptime_percent=uptime,
            avg_latency_ms=avg_latency,
            points=points,
        )
