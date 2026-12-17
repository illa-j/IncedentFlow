from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from domain.entities.monitor import (
    Monitor,
    MonitorCheck,
    MonitorStatsRange,
    MonitorView,
)
from domain.enums import MonitorStatus


class MonitorCreateSchema(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    url: str = Field(min_length=1, max_length=2048)
    expected_status: int = Field(default=200, ge=100, le=599)
    interval_seconds: int = Field(default=60, ge=30, le=86400)
    timeout_seconds: int = Field(default=10, ge=1, le=30)
    failure_threshold: int = Field(default=2, ge=1, le=10)

    @field_validator("name", "url")
    @classmethod
    def _strip_required(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Value cannot be empty.")
        return stripped


class MonitorUpdateSchema(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    url: str | None = Field(default=None, min_length=1, max_length=2048)
    expected_status: int | None = Field(default=None, ge=100, le=599)
    interval_seconds: int | None = Field(default=None, ge=30, le=86400)
    timeout_seconds: int | None = Field(default=None, ge=1, le=30)
    is_active: bool | None = None
    failure_threshold: int | None = Field(default=None, ge=1, le=10)

    @field_validator("name", "url")
    @classmethod
    def _strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Value cannot be empty.")
        return stripped


class MonitorCheckSchema(BaseModel):
    id: int | None = Field(examples=[1])
    monitor_id: UUID
    checked_at: datetime
    region: str
    status_code: int | None
    latency_ms: int | None
    ok: bool
    error_code: str | None
    error_message: str | None

    @classmethod
    def from_entity(cls, check: MonitorCheck) -> MonitorCheckSchema:
        return cls(
            id=check.id,
            monitor_id=check.monitor_id,
            checked_at=check.checked_at,
            region=check.region,
            status_code=check.status_code,
            latency_ms=check.latency_ms,
            ok=check.ok,
            error_code=check.error_code,
            error_message=check.error_message,
        )


class MonitorSchema(BaseModel):
    id: UUID
    name: str
    url: str
    method: str
    expected_status: int
    interval_seconds: int
    timeout_seconds: int
    is_active: bool
    status: MonitorStatus
    consecutive_failures: int
    failure_threshold: int
    last_status_code: int | None
    last_latency_ms: int | None
    last_error: str | None
    last_checked_at: datetime | None
    next_check_at: datetime
    created_at: datetime | None
    updated_at: datetime | None
    uptime_24h: float | None
    uptime_90d: float | None
    avg_latency_ms: int | None

    @classmethod
    def from_view(cls, view: MonitorView) -> MonitorSchema:
        monitor: Monitor = view.monitor
        return cls(
            id=monitor.id,
            name=monitor.name,
            url=monitor.url,
            method=monitor.method,
            expected_status=monitor.expected_status,
            interval_seconds=monitor.interval_seconds,
            timeout_seconds=monitor.timeout_seconds,
            is_active=monitor.is_active,
            status=monitor.status,
            consecutive_failures=monitor.consecutive_failures,
            failure_threshold=monitor.failure_threshold,
            last_status_code=monitor.last_status_code,
            last_latency_ms=monitor.last_latency_ms,
            last_error=monitor.last_error,
            last_checked_at=monitor.last_checked_at,
            next_check_at=monitor.next_check_at,
            created_at=monitor.created_at,
            updated_at=monitor.updated_at,
            uptime_24h=view.uptime_24h,
            uptime_90d=view.uptime_90d,
            avg_latency_ms=view.avg_latency_ms,
        )


class MonitorDetailSchema(MonitorSchema):
    recent_checks: list[MonitorCheckSchema]

    @classmethod
    def from_view_and_checks(
        cls, view: MonitorView, checks: list[MonitorCheck]
    ) -> MonitorDetailSchema:
        base = MonitorSchema.from_view(view)
        return cls(
            **base.model_dump(),
            recent_checks=[
                MonitorCheckSchema.from_entity(check) for check in checks
            ],
        )


class MonitorStatsPointSchema(BaseModel):
    bucket_start: datetime
    total_checks: int
    successful_checks: int
    avg_latency_ms: int | None
    min_latency_ms: int | None
    max_latency_ms: int | None


class MonitorStatsResponseSchema(BaseModel):
    monitor_id: UUID
    range: str
    uptime_percent: float | None
    avg_latency_ms: int | None
    points: list[MonitorStatsPointSchema]

    @classmethod
    def from_entity(cls, stats: MonitorStatsRange) -> MonitorStatsResponseSchema:
        return cls(
            monitor_id=stats.monitor_id,
            range=stats.range,
            uptime_percent=stats.uptime_percent,
            avg_latency_ms=stats.avg_latency_ms,
            points=[
                MonitorStatsPointSchema(
                    bucket_start=point.bucket_start,
                    total_checks=point.total_checks,
                    successful_checks=point.successful_checks,
                    avg_latency_ms=point.avg_latency_ms,
                    min_latency_ms=point.min_latency_ms,
                    max_latency_ms=point.max_latency_ms,
                )
                for point in stats.points
            ],
        )
