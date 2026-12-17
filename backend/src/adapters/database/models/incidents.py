from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from adapters.database.models.base import Base, TimestampMixin
from adapters.database.types import UUID_PRIMARY_KEY
from domain.entities.incident import Incident, IncidentUpdate
from domain.enums import (
    AuthorType,
    IncidentSeverity,
    IncidentSource,
    IncidentStatus,
)


class IncidentModel(TimestampMixin, Base):
    __tablename__ = "incidents"
    __table_args__ = (
        CheckConstraint(
            "length(trim(title)) >= 1 AND length(title) <= 255",
            name="ck_incidents_title_length",
        ),
        CheckConstraint(
            "severity IN ('minor', 'major', 'critical')",
            name="ck_incidents_severity",
        ),
        CheckConstraint(
            "status IN ('investigating', 'identified', 'monitoring', 'resolved')",
            name="ck_incidents_status",
        ),
        CheckConstraint(
            "source IN ('probe', 'manual')",
            name="ck_incidents_source",
        ),
        Index("ix_incidents_monitor_started", "monitor_id", "started_at"),
        Index("ix_incidents_status_started", "status", "started_at"),
        Index(
            "uq_incidents_open_probe_per_monitor",
            "monitor_id",
            unique=True,
            postgresql_where=text("resolved_at IS NULL AND source = 'probe'"),
        ),
    )

    id: Mapped[UUID_PRIMARY_KEY]
    monitor_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("monitors.id", ondelete="CASCADE")
    )
    title: Mapped[str] = mapped_column(String(255))
    severity: Mapped[str] = mapped_column(
        String(16), default=IncidentSeverity.major.value
    )
    status: Mapped[str] = mapped_column(
        String(16), default=IncidentStatus.investigating.value
    )
    source: Mapped[str] = mapped_column(
        String(16), default=IncidentSource.probe.value
    )
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    resolved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    acknowledged_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    def to_entity(self) -> Incident:
        return Incident(
            id=self.id,
            monitor_id=self.monitor_id,
            title=self.title,
            severity=IncidentSeverity(self.severity),
            status=IncidentStatus(self.status),
            source=IncidentSource(self.source),
            started_at=self.started_at,
            resolved_at=self.resolved_at,
            created_at=self.created_at,
            updated_at=self.updated_at,
            acknowledged_at=self.acknowledged_at,
        )

    @classmethod
    def from_entity(cls, incident: Incident) -> IncidentModel:
        return cls(
            id=incident.id,
            monitor_id=incident.monitor_id,
            title=incident.title,
            severity=str(incident.severity),
            status=str(incident.status),
            source=str(incident.source),
            started_at=incident.started_at,
            resolved_at=incident.resolved_at,
            acknowledged_at=incident.acknowledged_at,
        )


class IncidentUpdateModel(Base):
    __tablename__ = "incident_updates"
    __table_args__ = (
        CheckConstraint(
            "length(message) >= 1 AND length(message) <= 2000",
            name="ck_incident_updates_message_length",
        ),
        CheckConstraint(
            "author_type IN ('user', 'admin', 'system')",
            name="ck_incident_updates_author_type",
        ),
        CheckConstraint(
            "status IS NULL OR status IN ('investigating', 'identified', 'monitoring', 'resolved')",
            name="ck_incident_updates_status",
        ),
        Index(
            "ix_incident_updates_incident_created",
            "incident_id",
            "created_at",
        ),
    )

    id: Mapped[UUID_PRIMARY_KEY]
    incident_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("incidents.id", ondelete="CASCADE")
    )
    status: Mapped[str | None] = mapped_column(String(16), nullable=True)
    message: Mapped[str] = mapped_column(Text)
    author_type: Mapped[str] = mapped_column(String(16))
    author_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default="CURRENT_TIMESTAMP",
    )

    def to_entity(self) -> IncidentUpdate:
        return IncidentUpdate(
            id=self.id,
            incident_id=self.incident_id,
            status=IncidentStatus(self.status) if self.status else None,
            message=self.message,
            author_type=AuthorType(self.author_type),
            author_id=self.author_id,
            created_at=self.created_at,
        )

    @classmethod
    def from_entity(cls, update: IncidentUpdate) -> IncidentUpdateModel:
        return cls(
            id=update.id,
            incident_id=update.incident_id,
            status=str(update.status) if update.status else None,
            message=update.message,
            author_type=str(update.author_type),
            author_id=update.author_id,
            created_at=update.created_at or datetime.now(UTC),
        )


class NotificationDeliveryModel(Base):
    __tablename__ = "notification_deliveries"
    __table_args__ = (
        Index(
            "ix_notification_deliveries_incident_id", "incident_id"
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    incident_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("incidents.id", ondelete="CASCADE")
    )
    dedup_key: Mapped[str] = mapped_column(String(128), unique=True)
    event: Mapped[str] = mapped_column(String(32))
    sent_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default="CURRENT_TIMESTAMP",
    )
