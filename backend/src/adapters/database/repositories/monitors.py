from __future__ import annotations

from datetime import UTC, datetime, timedelta
from enum import StrEnum
from uuid import UUID

from sqlalchemy import Float, Integer, cast, delete, func, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import (
    MonitorCheckModel,
    MonitorModel,
    MonitorStatsHourlyModel,
)
from domain.entities.monitor import (
    Monitor,
    MonitorCheck,
    MonitorStatsHourly,
    MonitorStatsSummary,
    ScheduledProbe,
)
from domain.enums import MonitorStatus
from domain.exceptions import DatabaseError
from ports.repositories import (
    MonitorCheckRepositoryInterface,
    MonitorRepositoryInterface,
    MonitorStatsRepositoryInterface,
)


def _value(value: object) -> object:
    if isinstance(value, StrEnum):
        return value.value
    return value


class MonitorRepository(MonitorRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def create(self, monitor: Monitor) -> Monitor:
        try:
            model = MonitorModel.from_entity(monitor)
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to create monitor", cause=exc) from exc

    async def find_by_id(self, monitor_id: UUID) -> Monitor | None:
        try:
            model = await self.db.scalar(
                select(MonitorModel).where(MonitorModel.id == monitor_id)
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find monitor", cause=exc) from exc

    async def find_by_user_and_id(
        self, user_id: UUID, monitor_id: UUID
    ) -> Monitor | None:
        try:
            model = await self.db.scalar(
                select(MonitorModel).where(
                    MonitorModel.id == monitor_id,
                    MonitorModel.user_id == user_id,
                )
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find monitor", cause=exc) from exc

    async def find_by_ids(self, monitor_ids: set[UUID]) -> list[Monitor]:
        if not monitor_ids:
            return []
        try:
            result = await self.db.scalars(
                select(MonitorModel).where(MonitorModel.id.in_(monitor_ids))
            )
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find monitors", cause=exc) from exc

    async def list_by_user(
        self,
        user_id: UUID,
        *,
        status: MonitorStatus | None = None,
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[Monitor]:
        try:
            stmt = select(MonitorModel).where(MonitorModel.user_id == user_id)
            if status is not None:
                stmt = stmt.where(MonitorModel.status == str(status))
            if search and search.strip():
                pattern = f"%{search.strip()}%"
                stmt = stmt.where(
                    or_(
                        MonitorModel.name.ilike(pattern),
                        MonitorModel.url.ilike(pattern),
                    )
                )
            stmt = (
                stmt.order_by(MonitorModel.created_at.desc(), MonitorModel.id.desc())
                .offset(skip)
                .limit(limit)
            )
            result = await self.db.scalars(stmt)
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to list monitors", cause=exc) from exc

    async def update_by_id(
        self, monitor_id: UUID, **fields: object
    ) -> Monitor | None:
        try:
            model = await self.db.get(MonitorModel, monitor_id)
            if model is None:
                return None
            for key, value in fields.items():
                if hasattr(model, key):
                    setattr(model, key, _value(value))
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to update monitor", cause=exc) from exc

    async def delete_by_id(self, monitor_id: UUID) -> bool:
        try:
            result = await self.db.execute(
                delete(MonitorModel).where(MonitorModel.id == monitor_id)
            )
            await self.db.flush()
            return int(result.rowcount or 0) > 0
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to delete monitor", cause=exc) from exc

    async def count_by_user_ids(
        self, user_ids: set[UUID]
    ) -> dict[UUID, int]:
        if not user_ids:
            return {}
        try:
            result = await self.db.execute(
                select(MonitorModel.user_id, func.count(MonitorModel.id))
                .where(MonitorModel.user_id.in_(user_ids))
                .group_by(MonitorModel.user_id)
            )
            return {
                user_id: int(count) for user_id, count in result.all()
            }
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to count monitors by user", cause=exc
            ) from exc

    async def claim_due(
        self, now: datetime, limit: int
    ) -> list[ScheduledProbe]:
        try:
            stmt = (
                select(MonitorModel)
                .where(
                    MonitorModel.is_active.is_(True),
                    MonitorModel.next_check_at <= now,
                )
                .order_by(MonitorModel.next_check_at.asc(), MonitorModel.id.asc())
                .limit(limit)
                .with_for_update(skip_locked=True)
            )
            result = await self.db.scalars(stmt)
            claimed: list[ScheduledProbe] = []
            for model in result.all():
                due_at = model.next_check_at
                if due_at.tzinfo is None:
                    due_at = due_at.replace(tzinfo=UTC)
                next_check_at = due_at + timedelta(seconds=model.interval_seconds)
                if next_check_at < now:
                    next_check_at = now
                model.next_check_at = next_check_at
                claimed.append(
                    ScheduledProbe(monitor_id=model.id, due_at=due_at)
                )
            await self.db.flush()
            return claimed
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to claim due monitors", cause=exc) from exc


class MonitorCheckRepository(MonitorCheckRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def create(self, check: MonitorCheck) -> MonitorCheck:
        try:
            model = MonitorCheckModel.from_entity(check)
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to create monitor check", cause=exc) from exc

    async def list_by_monitor(
        self,
        monitor_id: UUID,
        *,
        since: datetime | None = None,
        limit: int = 200,
    ) -> list[MonitorCheck]:
        try:
            stmt = select(MonitorCheckModel).where(
                MonitorCheckModel.monitor_id == monitor_id
            )
            if since is not None:
                stmt = stmt.where(MonitorCheckModel.checked_at >= since)
            stmt = stmt.order_by(
                MonitorCheckModel.checked_at.desc(),
                MonitorCheckModel.id.desc(),
            ).limit(limit)
            result = await self.db.scalars(stmt)
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to list monitor checks", cause=exc) from exc

    async def delete_older_than(self, cutoff: datetime) -> int:
        try:
            result = await self.db.execute(
                delete(MonitorCheckModel).where(
                    MonitorCheckModel.checked_at < cutoff
                )
            )
            await self.db.flush()
            return int(result.rowcount or 0)
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to cleanup monitor checks", cause=exc) from exc


class MonitorStatsRepository(MonitorStatsRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def upsert_hourly(
        self,
        monitor_id: UUID,
        bucket_start: datetime,
        *,
        ok: bool,
        latency_ms: int | None,
    ) -> None:
        try:
            ok_value = 1 if ok else 0
            insert_stmt = pg_insert(MonitorStatsHourlyModel).values(
                monitor_id=monitor_id,
                bucket_start=bucket_start,
                total_checks=1,
                successful_checks=ok_value,
                avg_latency_ms=latency_ms,
                min_latency_ms=latency_ms,
                max_latency_ms=latency_ms,
            )
            total = MonitorStatsHourlyModel.total_checks
            update_set: dict[str, object] = {
                "total_checks": total + 1,
                "successful_checks": MonitorStatsHourlyModel.successful_checks
                + ok_value,
            }
            if latency_ms is not None:
                avg = MonitorStatsHourlyModel.avg_latency_ms
                avg_sum = func.coalesce(avg, 0) * total + latency_ms
                update_set.update(
                    {
                        "avg_latency_ms": cast(
                            func.round(
                                cast(avg_sum, Float()) / (total + 1)
                            ),
                            Integer,
                        ),
                        "min_latency_ms": func.least(
                            func.coalesce(
                                MonitorStatsHourlyModel.min_latency_ms,
                                latency_ms,
                            ),
                            latency_ms,
                        ),
                        "max_latency_ms": func.greatest(
                            func.coalesce(
                                MonitorStatsHourlyModel.max_latency_ms,
                                latency_ms,
                            ),
                            latency_ms,
                        ),
                    }
                )
            stmt = insert_stmt.on_conflict_do_update(
                index_elements=["monitor_id", "bucket_start"],
                set_=update_set,
            )
            await self.db.execute(stmt)
            await self.db.flush()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to update monitor stats", cause=exc) from exc

    async def list_range(
        self, monitor_id: UUID, start: datetime, end: datetime
    ) -> list[MonitorStatsHourly]:
        try:
            stmt = (
                select(MonitorStatsHourlyModel)
                .where(
                    MonitorStatsHourlyModel.monitor_id == monitor_id,
                    MonitorStatsHourlyModel.bucket_start >= start,
                    MonitorStatsHourlyModel.bucket_start < end,
                )
                .order_by(MonitorStatsHourlyModel.bucket_start.asc())
            )
            result = await self.db.scalars(stmt)
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to list monitor stats", cause=exc) from exc

    async def summaries_for_monitors(
        self,
        monitor_ids: set[UUID],
        *,
        start: datetime,
        end: datetime,
    ) -> dict[UUID, MonitorStatsSummary]:
        if not monitor_ids:
            return {}
        try:
            total = func.sum(MonitorStatsHourlyModel.total_checks)
            successful = func.sum(MonitorStatsHourlyModel.successful_checks)
            latency_sum = func.coalesce(
                func.sum(
                    func.coalesce(MonitorStatsHourlyModel.avg_latency_ms, 0)
                    * MonitorStatsHourlyModel.total_checks
                ),
                0,
            )
            avg_expr = cast(
                func.round(cast(latency_sum, Float()) / func.nullif(total, 0)),
                Integer,
            )
            stmt = (
                select(
                    MonitorStatsHourlyModel.monitor_id,
                    total.label("total_checks"),
                    successful.label("successful_checks"),
                    avg_expr.label("avg_latency_ms"),
                )
                .where(
                    MonitorStatsHourlyModel.monitor_id.in_(monitor_ids),
                    MonitorStatsHourlyModel.bucket_start >= start,
                    MonitorStatsHourlyModel.bucket_start < end,
                )
                .group_by(MonitorStatsHourlyModel.monitor_id)
            )
            result = await self.db.execute(stmt)
            summaries: dict[UUID, MonitorStatsSummary] = {}
            for row in result.all():
                summaries[row.monitor_id] = MonitorStatsSummary(
                    total_checks=int(row.total_checks or 0),
                    successful_checks=int(row.successful_checks or 0),
                    avg_latency_ms=(
                        int(row.avg_latency_ms)
                        if row.avg_latency_ms is not None
                        else None
                    ),
                )
            return summaries
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to summarize monitor stats", cause=exc) from exc

    async def delete_older_than(self, cutoff: datetime) -> int:
        try:
            result = await self.db.execute(
                delete(MonitorStatsHourlyModel).where(
                    MonitorStatsHourlyModel.bucket_start < cutoff
                )
            )
            await self.db.flush()
            return int(result.rowcount or 0)
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to cleanup monitor stats", cause=exc
            ) from exc
