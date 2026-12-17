from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator

from domain.entities.incident import (
    Incident,
    IncidentDetail,
    IncidentUpdate,
    IncidentWithMonitor,
)
from domain.entities.monitor import Monitor
from domain.enums import (
    AuthorType,
    IncidentSeverity,
    IncidentSource,
    IncidentStatus,
)


class IncidentUpdateSchema(BaseModel):
    id: UUID
    incident_id: UUID
    status: IncidentStatus | None
    message: str
    author_type: AuthorType
    author_id: UUID | None
    created_at: datetime | None

    @classmethod
    def from_entity(cls, update: IncidentUpdate) -> IncidentUpdateSchema:
        return cls(
            id=update.id,
            incident_id=update.incident_id,
            status=update.status,
            message=update.message,
            author_type=update.author_type,
            author_id=update.author_id,
            created_at=update.created_at,
        )


class IncidentSchema(BaseModel):
    id: UUID
    monitor_id: UUID
    monitor_name: str
    title: str
    severity: IncidentSeverity
    status: IncidentStatus
    source: IncidentSource
    started_at: datetime
    resolved_at: datetime | None
    acknowledged_at: datetime | None
    created_at: datetime | None
    updated_at: datetime | None

    @classmethod
    def from_incident_and_monitor(
        cls, incident: Incident, monitor: Monitor
    ) -> IncidentSchema:
        return cls(
            id=incident.id,
            monitor_id=incident.monitor_id,
            monitor_name=monitor.name,
            title=incident.title,
            severity=incident.severity,
            status=incident.status,
            source=incident.source,
            started_at=incident.started_at,
            resolved_at=incident.resolved_at,
            acknowledged_at=incident.acknowledged_at,
            created_at=incident.created_at,
            updated_at=incident.updated_at,
        )

    @classmethod
    def from_with_monitor(
        cls, item: IncidentWithMonitor
    ) -> IncidentSchema:
        return cls.from_incident_and_monitor(item.incident, item.monitor)


class IncidentDetailSchema(IncidentSchema):
    updates: list[IncidentUpdateSchema]

    @classmethod
    def from_detail(cls, detail: IncidentDetail) -> IncidentDetailSchema:
        base = IncidentSchema.from_incident_and_monitor(
            detail.incident, detail.monitor
        )
        return cls(
            **base.model_dump(),
            updates=[
                IncidentUpdateSchema.from_entity(update)
                for update in detail.updates
            ],
        )


class IncidentUpdateCreateSchema(BaseModel):
    message: str | None = Field(default=None, min_length=1, max_length=2000)
    status: IncidentStatus | None = None

    @field_validator("message")
    @classmethod
    def _strip_message(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Message cannot be empty.")
        return stripped

    @model_validator(mode="after")
    def _require_message_or_status(self) -> IncidentUpdateCreateSchema:
        if self.message is None and self.status is None:
            raise ValueError("Provide a message or an incident status.")
        return self


class IncidentCreateSchema(BaseModel):
    title: str | None = Field(default=None, max_length=255)
    severity: IncidentSeverity = IncidentSeverity.major
    message: str | None = Field(default=None, min_length=1, max_length=2000)

    @field_validator("title", "message")
    @classmethod
    def _strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Value cannot be empty.")
        return stripped
