from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from domain.entities.monitor import Monitor
from domain.enums import (
    AuthorType,
    IncidentSeverity,
    IncidentSource,
    IncidentStatus,
)


@dataclass
class Incident:
    id: UUID
    monitor_id: UUID
    title: str
    severity: IncidentSeverity
    status: IncidentStatus
    source: IncidentSource
    started_at: datetime
    resolved_at: datetime | None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    acknowledged_at: datetime | None = None


@dataclass
class IncidentUpdate:
    id: UUID
    incident_id: UUID
    status: IncidentStatus | None
    message: str
    author_type: AuthorType
    author_id: UUID | None
    created_at: datetime | None = None


@dataclass
class IncidentWithMonitor:
    incident: Incident
    monitor: Monitor


@dataclass
class IncidentDetail:
    incident: Incident
    monitor: Monitor
    updates: list[IncidentUpdate]
