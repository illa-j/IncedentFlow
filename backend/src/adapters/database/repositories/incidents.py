from __future__ import annotations

from datetime import UTC, datetime
from enum import StrEnum
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import (
    IncidentModel,
    IncidentUpdateModel,
    MonitorModel,
    NotificationDeliveryModel,
)
from domain.entities.incident import Incident, IncidentUpdate
from domain.enums import IncidentSeverity, IncidentStatus
from domain.exceptions import DatabaseError
from ports.repositories import (
    IncidentRepositoryInterface,
    NotificationDeliveryRepositoryInterface,
)


def _value(value: object) -> object:
    if isinstance(value, StrEnum):
        return value.value
    return value


class IncidentRepository(IncidentRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def create(self, incident: Incident) -> Incident:
        try:
            model = IncidentModel.from_entity(incident)
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to create incident", cause=exc) from exc

    async def find_by_id(self, incident_id: UUID) -> Incident | None:
        try:
            model = await self.db.scalar(
                select(IncidentModel).where(IncidentModel.id == incident_id)
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find incident", cause=exc) from exc

    async def find_for_user(
        self, incident_id: UUID, user_id: UUID
    ) -> Incident | None:
        try:
            model = await self.db.scalar(
                select(IncidentModel)
                .join(MonitorModel, IncidentModel.monitor_id == MonitorModel.id)
                .where(
                    IncidentModel.id == incident_id,
                    MonitorModel.user_id == user_id,
                )
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find incident", cause=exc) from exc

    async def find_open_probe_incident(
        self, monitor_id: UUID
    ) -> Incident | None:
        try:
            model = await self.db.scalar(
                select(IncidentModel)
                .where(
                    IncidentModel.monitor_id == monitor_id,
                    IncidentModel.source == "probe",
                    IncidentModel.resolved_at.is_(None),
                )
                .order_by(IncidentModel.started_at.desc())
                .limit(1)
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find open incident", cause=exc) from exc

    async def list_for_user(
        self,
        user_id: UUID,
        *,
        status: IncidentStatus | None = None,
        severity: IncidentSeverity | None = None,
        monitor_id: UUID | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[Incident]:
        try:
            stmt = (
                select(IncidentModel)
                .join(MonitorModel, IncidentModel.monitor_id == MonitorModel.id)
                .where(MonitorModel.user_id == user_id)
            )
            if status is not None:
                stmt = stmt.where(IncidentModel.status == str(status))
            if severity is not None:
                stmt = stmt.where(IncidentModel.severity == str(severity))
            if monitor_id is not None:
                stmt = stmt.where(IncidentModel.monitor_id == monitor_id)
            stmt = (
                stmt.order_by(
                    IncidentModel.started_at.desc(), IncidentModel.id.desc()
                )
                .offset(skip)
                .limit(limit)
            )
            result = await self.db.scalars(stmt)
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to list incidents", cause=exc) from exc

    async def list_open_for_monitors(
        self, monitor_ids: set[UUID]
    ) -> list[Incident]:
        if not monitor_ids:
            return []
        try:
            stmt = (
                select(IncidentModel)
                .where(
                    IncidentModel.monitor_id.in_(monitor_ids),
                    IncidentModel.resolved_at.is_(None),
                )
                .order_by(
                    IncidentModel.started_at.desc(), IncidentModel.id.desc()
                )
            )
            result = await self.db.scalars(stmt)
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to list open incidents", cause=exc) from exc

    async def update_incident(
        self, incident_id: UUID, **fields: object
    ) -> Incident | None:
        try:
            model = await self.db.get(IncidentModel, incident_id)
            if model is None:
                return None
            for key, value in fields.items():
                if hasattr(model, key):
                    setattr(model, key, _value(value))
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to update incident", cause=exc) from exc

    async def add_update(self, update: IncidentUpdate) -> IncidentUpdate:
        try:
            model = IncidentUpdateModel.from_entity(update)
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to create incident update", cause=exc) from exc

    async def list_updates(self, incident_id: UUID) -> list[IncidentUpdate]:
        try:
            stmt = (
                select(IncidentUpdateModel)
                .where(IncidentUpdateModel.incident_id == incident_id)
                .order_by(
                    IncidentUpdateModel.created_at.asc(),
                    IncidentUpdateModel.id.asc(),
                )
            )
            result = await self.db.scalars(stmt)
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to list incident updates", cause=exc) from exc

    async def find_update_by_id(
        self, update_id: UUID
    ) -> IncidentUpdate | None:
        try:
            model = await self.db.scalar(
                select(IncidentUpdateModel).where(
                    IncidentUpdateModel.id == update_id
                )
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find incident update", cause=exc) from exc


class NotificationDeliveryRepository(
    NotificationDeliveryRepositoryInterface
):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def exists(self, dedup_key: str) -> bool:
        try:
            value = await self.db.scalar(
                select(NotificationDeliveryModel.id)
                .where(NotificationDeliveryModel.dedup_key == dedup_key)
                .limit(1)
            )
            return value is not None
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to find notification delivery", cause=exc
            ) from exc

    async def create(
        self, incident_id: UUID, dedup_key: str, event: str
    ) -> None:
        try:
            stmt = (
                pg_insert(NotificationDeliveryModel)
                .values(
                    incident_id=incident_id,
                    dedup_key=dedup_key,
                    event=event,
                    sent_at=datetime.now(UTC),
                )
                .on_conflict_do_nothing(index_elements=["dedup_key"])
            )
            await self.db.execute(stmt)
            await self.db.flush()
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to save notification delivery", cause=exc
            ) from exc
