from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column

from adapters.database.models.base import Base, TimestampMixin
from adapters.database.types import UUID_PRIMARY_KEY
from domain.entities.monitor import (
    Monitor,
    MonitorCheck,
    MonitorStatsHourly,
)
from domain.enums import MonitorStatus


class MonitorModel(TimestampMixin, Base):
    __tablename__ = "monitors"
    __table_args__ = (
        CheckConstraint(
            "length(trim(name)) >= 1 AND length(name) <= 120",
            name="ck_monitors_name_length",
        ),
        CheckConstraint(
            "length(url) >= 1 AND length(url) <= 2048",
            name="ck_monitors_url_length",
        ),
        CheckConstraint(
            "interval_seconds >= 30 AND interval_seconds <= 86400",
            name="ck_monitors_interval_seconds",
        ),
        CheckConstraint(
            "timeout_seconds >= 1 AND timeout_seconds <= 30",
            name="ck_monitors_timeout_seconds",
        ),
        CheckConstraint(
            "expected_status >= 100 AND expected_status <= 599",
            name="ck_monitors_expected_status",
        ),
        CheckConstraint(
            "failure_threshold >= 1 AND failure_threshold <= 10",
            name="ck_monitors_failure_threshold",
        ),
        CheckConstraint(
            "consecutive_failures >= 0",
            name="ck_monitors_consecutive_failures",
        ),
        CheckConstraint(
            "status IN ('pending', 'operational', 'degraded', 'down')",
            name="ck_monitors_status",
        ),
        Index("ix_monitors_active_next_check", "is_active", "next_check_at"),
    )

    id: Mapped[UUID_PRIMARY_KEY]
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(120))
    url: Mapped[str] = mapped_column(String(2048))
    method: Mapped[str] = mapped_column(
        String(8), default="GET", server_default="GET"
    )
    expected_status: Mapped[int] = mapped_column(
        SmallInteger, default=200, server_default="200"
    )
    interval_seconds: Mapped[int] = mapped_column(
        Integer, default=60, server_default="60"
    )
    timeout_seconds: Mapped[int] = mapped_column(
        Integer, default=10, server_default="10"
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default="true"
    )
    status: Mapped[str] = mapped_column(
        String(16),
        default=MonitorStatus.pending.value,
        server_default=MonitorStatus.pending.value,
    )
    consecutive_failures: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0"
    )
    failure_threshold: Mapped[int] = mapped_column(
        Integer, default=2, server_default="2"
    )
    last_status_code: Mapped[int | None] = mapped_column(Integer, nullable=True)
    last_latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    last_error: Mapped[str | None] = mapped_column(String(255), nullable=True)
    last_checked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    next_check_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default="CURRENT_TIMESTAMP",
    )

    def to_entity(self) -> Monitor:
        return Monitor(
            id=self.id,
            user_id=self.user_id,
            name=self.name,
            url=self.url,
            method=self.method,
            expected_status=self.expected_status,
            interval_seconds=self.interval_seconds,
            timeout_seconds=self.timeout_seconds,
            is_active=self.is_active,
            status=MonitorStatus(self.status),
            consecutive_failures=self.consecutive_failures,
            failure_threshold=self.failure_threshold,
            last_status_code=self.last_status_code,
            last_latency_ms=self.last_latency_ms,
            last_error=self.last_error,
            last_checked_at=self.last_checked_at,
            next_check_at=self.next_check_at,
            created_at=self.created_at,
            updated_at=self.updated_at,
        )

    @classmethod
    def from_entity(cls, monitor: Monitor) -> MonitorModel:
        return cls(
            id=monitor.id,
            user_id=monitor.user_id,
            name=monitor.name,
            url=monitor.url,
            method=monitor.method,
            expected_status=monitor.expected_status,
            interval_seconds=monitor.interval_seconds,
            timeout_seconds=monitor.timeout_seconds,
            is_active=monitor.is_active,
            status=str(monitor.status),
            consecutive_failures=monitor.consecutive_failures,
            failure_threshold=monitor.failure_threshold,
            last_status_code=monitor.last_status_code,
            last_latency_ms=monitor.last_latency_ms,
            last_error=monitor.last_error,
            last_checked_at=monitor.last_checked_at,
            next_check_at=monitor.next_check_at,
        )


class MonitorCheckModel(Base):
    __tablename__ = "monitor_checks"
    __table_args__ = (
        CheckConstraint("latency_ms IS NULL OR latency_ms >= 0", name="ck_checks_latency"),
        Index("ix_monitor_checks_monitor_checked", "monitor_id", "checked_at"),
        Index("ix_monitor_checks_checked_at", "checked_at"),
    )

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True, autoincrement=True
    )
    monitor_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("monitors.id", ondelete="CASCADE")
    )
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    region: Mapped[str] = mapped_column(String(32))
    status_code: Mapped[int | None] = mapped_column(Integer, nullable=True)
    latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ok: Mapped[bool] = mapped_column(Boolean)
    error_code: Mapped[str | None] = mapped_column(String(32), nullable=True)
    error_message: Mapped[str | None] = mapped_column(String(255), nullable=True)

    def to_entity(self) -> MonitorCheck:
        return MonitorCheck(
            id=self.id,
            monitor_id=self.monitor_id,
            checked_at=self.checked_at,
            region=self.region,
            status_code=self.status_code,
            latency_ms=self.latency_ms,
            ok=self.ok,
            error_code=self.error_code,
            error_message=self.error_message,
        )

    @classmethod
    def from_entity(cls, check: MonitorCheck) -> MonitorCheckModel:
        return cls(
            monitor_id=check.monitor_id,
            checked_at=check.checked_at,
            region=check.region,
            status_code=check.status_code,
            latency_ms=check.latency_ms,
            ok=check.ok,
            error_code=check.error_code,
            error_message=check.error_message,
        )


class MonitorStatsHourlyModel(Base):
    __tablename__ = "monitor_stats_hourly"
    __table_args__ = (
        CheckConstraint("total_checks >= 0", name="ck_stats_total_checks"),
        CheckConstraint(
            "successful_checks >= 0 AND successful_checks <= total_checks",
            name="ck_stats_successful_checks",
        ),
    )

    monitor_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("monitors.id", ondelete="CASCADE"), primary_key=True
    )
    bucket_start: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), primary_key=True
    )
    total_checks: Mapped[int] = mapped_column(Integer, default=0)
    successful_checks: Mapped[int] = mapped_column(Integer, default=0)
    avg_latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    min_latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    max_latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)

    def to_entity(self) -> MonitorStatsHourly:
        return MonitorStatsHourly(
            monitor_id=self.monitor_id,
            bucket_start=self.bucket_start,
            total_checks=self.total_checks,
            successful_checks=self.successful_checks,
            avg_latency_ms=self.avg_latency_ms,
            min_latency_ms=self.min_latency_ms,
            max_latency_ms=self.max_latency_ms,
        )
