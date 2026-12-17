from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from domain.enums import MonitorStatus


@dataclass
class Monitor:
    id: UUID
    user_id: UUID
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
    created_at: datetime | None = None
    updated_at: datetime | None = None


@dataclass
class MonitorCheck:
    id: int | None
    monitor_id: UUID
    checked_at: datetime
    region: str
    status_code: int | None
    latency_ms: int | None
    ok: bool
    error_code: str | None = None
    error_message: str | None = None


@dataclass
class MonitorStatsHourly:
    monitor_id: UUID
    bucket_start: datetime
    total_checks: int
    successful_checks: int
    avg_latency_ms: int | None
    min_latency_ms: int | None
    max_latency_ms: int | None


@dataclass
class MonitorStatsSummary:
    total_checks: int = 0
    successful_checks: int = 0
    avg_latency_ms: int | None = None

    @property
    def uptime_percent(self) -> float | None:
        if self.total_checks <= 0:
            return None
        return round(self.successful_checks / self.total_checks * 100, 2)


@dataclass
class MonitorView:
    monitor: Monitor
    uptime_24h: float | None
    uptime_90d: float | None
    avg_latency_ms: int | None


@dataclass
class MonitorStatsPoint:
    bucket_start: datetime
    total_checks: int
    successful_checks: int
    avg_latency_ms: int | None
    min_latency_ms: int | None
    max_latency_ms: int | None


@dataclass
class MonitorStatsRange:
    monitor_id: UUID
    range: str
    uptime_percent: float | None
    avg_latency_ms: int | None
    points: list[MonitorStatsPoint]


@dataclass
class ProbeResult:
    ok: bool
    status_code: int | None
    latency_ms: int
    error_code: str | None = None
    error_message: str | None = None


@dataclass
class ProbeOutcome:
    monitor_id: UUID
    monitor_status: MonitorStatus
    check_id: int | None = None
    opened_incident_id: UUID | None = None
    resolved_incident_id: UUID | None = None
    skipped: bool = False


@dataclass
class ScheduledProbe:
    monitor_id: UUID
    due_at: datetime
