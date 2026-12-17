from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column

from adapters.database.models.base import Base, TimestampMixin
from adapters.database.types import UUID_PRIMARY_KEY
from domain.entities.status_page import StatusPage


class StatusPageModel(TimestampMixin, Base):
    __tablename__ = "status_pages"
    __table_args__ = (
        CheckConstraint(
            "length(trim(title)) >= 1 AND length(title) <= 120",
            name="ck_status_pages_title_length",
        ),
        CheckConstraint(
            "slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'",
            name="ck_status_pages_slug_format",
        ),
        CheckConstraint(
            "description IS NULL OR length(description) <= 500",
            name="ck_status_pages_description_length",
        ),
    )

    id: Mapped[UUID_PRIMARY_KEY]
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_public: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false"
    )

    def to_entity(self) -> StatusPage:
        return StatusPage(
            id=self.id,
            user_id=self.user_id,
            slug=self.slug,
            title=self.title,
            description=self.description,
            is_public=self.is_public,
            created_at=self.created_at,
            updated_at=self.updated_at,
        )

    @classmethod
    def from_entity(cls, page: StatusPage) -> StatusPageModel:
        return cls(
            id=page.id,
            user_id=page.user_id,
            slug=page.slug,
            title=page.title,
            description=page.description,
            is_public=page.is_public,
        )


class StatusPageMonitorModel(Base):
    __tablename__ = "status_page_monitors"
    __table_args__ = (
        Index("ix_status_page_monitors_monitor_id", "monitor_id"),
    )

    status_page_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("status_pages.id", ondelete="CASCADE"), primary_key=True
    )
    monitor_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("monitors.id", ondelete="CASCADE"), primary_key=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default="CURRENT_TIMESTAMP",
    )
