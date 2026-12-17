from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from domain.entities.incident import IncidentDetail
from domain.entities.monitor import MonitorView
from domain.entities.status_page import (
    PublicStatusPage,
    StatusPage,
    StatusPageWithMonitors,
)
from domain.enums import IncidentSeverity, IncidentStatus, MonitorStatus

SLUG_PATTERN = r"^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$"


class StatusPageSchema(BaseModel):
    id: UUID
    user_id: UUID
    slug: str
    title: str
    description: str | None
    is_public: bool
    monitor_ids: list[UUID]
    created_at: datetime | None
    updated_at: datetime | None

    @classmethod
    def from_parts(
        cls, page: StatusPage, monitor_ids: list[UUID]
    ) -> StatusPageSchema:
        return cls(
            id=page.id,
            user_id=page.user_id,
            slug=page.slug,
            title=page.title,
            description=page.description,
            is_public=page.is_public,
            monitor_ids=monitor_ids,
            created_at=page.created_at,
            updated_at=page.updated_at,
        )

    @classmethod
    def from_with_monitors(
        cls, item: StatusPageWithMonitors
    ) -> StatusPageSchema:
        return cls.from_parts(item.page, item.monitor_ids)


class StatusPageCreateSchema(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    slug: str = Field(min_length=3, max_length=64, pattern=SLUG_PATTERN)
    description: str | None = Field(default=None, max_length=500)
    is_public: bool = False

    @field_validator("title")
    @classmethod
    def _strip_title(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Title cannot be empty.")
        return stripped

    @field_validator("slug")
    @classmethod
    def _strip_slug(cls, value: str) -> str:
        return value.strip().lower()

    @field_validator("description")
    @classmethod
    def _strip_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if len(stripped) > 500:
            raise ValueError("Description must not exceed 500 characters.")
        return stripped


class StatusPageUpdateSchema(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    slug: str | None = Field(
        default=None, min_length=3, max_length=64, pattern=SLUG_PATTERN
    )
    description: str | None = Field(default=None, max_length=500)
    is_public: bool | None = None

    @field_validator("title")
    @classmethod
    def _strip_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Title cannot be empty.")
        return stripped

    @field_validator("slug")
    @classmethod
    def _strip_slug(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip().lower()

    @field_validator("description")
    @classmethod
    def _strip_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if len(stripped) > 500:
            raise ValueError("Description must not exceed 500 characters.")
        return stripped


class StatusPageMonitorLinkSchema(BaseModel):
    monitor_id: UUID


class PublicStatusMonitorSchema(BaseModel):
    id: UUID
    name: str
    status: MonitorStatus
    last_checked_at: datetime | None
    uptime_24h: float | None
    uptime_90d: float | None
    avg_latency_ms: int | None

    @classmethod
    def from_view(cls, view: MonitorView) -> PublicStatusMonitorSchema:
        monitor = view.monitor
        return cls(
            id=monitor.id,
            name=monitor.name,
            status=monitor.status,
            last_checked_at=monitor.last_checked_at,
            uptime_24h=view.uptime_24h,
            uptime_90d=view.uptime_90d,
            avg_latency_ms=view.avg_latency_ms,
        )


class PublicStatusIncidentUpdateSchema(BaseModel):
    message: str
    status: IncidentStatus | None
    created_at: datetime | None


class PublicStatusIncidentSchema(BaseModel):
    id: UUID
    monitor_id: UUID
    monitor_name: str
    title: str
    severity: IncidentSeverity
    status: IncidentStatus
    started_at: datetime
    updates: list[PublicStatusIncidentUpdateSchema]

    @classmethod
    def from_detail(cls, detail: IncidentDetail) -> PublicStatusIncidentSchema:
        return cls(
            id=detail.incident.id,
            monitor_id=detail.incident.monitor_id,
            monitor_name=detail.monitor.name,
            title=detail.incident.title,
            severity=detail.incident.severity,
            status=detail.incident.status,
            started_at=detail.incident.started_at,
            updates=[
                PublicStatusIncidentUpdateSchema(
                    message=update.message,
                    status=update.status,
                    created_at=update.created_at,
                )
                for update in detail.updates
            ],
        )


class PublicStatusPageSchema(BaseModel):
    slug: str
    title: str
    description: str | None
    updated_at: datetime | None
    monitors: list[PublicStatusMonitorSchema]
    active_incidents: list[PublicStatusIncidentSchema]

    @classmethod
    def from_public_page(
        cls, status_page: PublicStatusPage
    ) -> PublicStatusPageSchema:
        return cls(
            slug=status_page.page.slug,
            title=status_page.page.title,
            description=status_page.page.description,
            updated_at=status_page.page.updated_at,
            monitors=[
                PublicStatusMonitorSchema.from_view(view)
                for view in status_page.monitors
            ],
            active_incidents=[
                PublicStatusIncidentSchema.from_detail(detail)
                for detail in status_page.active_incidents
            ],
        )
