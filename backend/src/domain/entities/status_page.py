from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from domain.entities.incident import IncidentDetail
from domain.entities.monitor import MonitorView


@dataclass
class StatusPage:
    id: UUID
    user_id: UUID
    slug: str
    title: str
    description: str | None
    is_public: bool
    created_at: datetime | None = None
    updated_at: datetime | None = None


@dataclass
class StatusPageWithMonitors:
    page: StatusPage
    monitor_ids: list[UUID]


@dataclass
class PublicStatusPage:
    page: StatusPage
    monitors: list[MonitorView]
    active_incidents: list[IncidentDetail]
