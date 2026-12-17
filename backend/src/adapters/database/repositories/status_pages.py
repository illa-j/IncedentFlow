from __future__ import annotations

from uuid import UUID

from sqlalchemy import delete, func, select
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import (
    StatusPageModel,
    StatusPageMonitorModel,
)
from domain.entities.status_page import StatusPage
from domain.exceptions import DatabaseError
from ports.repositories import StatusPageRepositoryInterface


class StatusPageRepository(StatusPageRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def create(self, page: StatusPage) -> StatusPage:
        try:
            model = StatusPageModel.from_entity(page)
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to create status page", cause=exc) from exc

    async def find_by_id(self, page_id: UUID) -> StatusPage | None:
        try:
            model = await self.db.scalar(
                select(StatusPageModel).where(StatusPageModel.id == page_id)
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find status page", cause=exc) from exc

    async def find_by_user_and_id(
        self, user_id: UUID, page_id: UUID
    ) -> StatusPage | None:
        try:
            model = await self.db.scalar(
                select(StatusPageModel).where(
                    StatusPageModel.id == page_id,
                    StatusPageModel.user_id == user_id,
                )
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find status page", cause=exc) from exc

    async def find_by_slug(self, slug: str) -> StatusPage | None:
        try:
            model = await self.db.scalar(
                select(StatusPageModel).where(StatusPageModel.slug == slug)
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find status page", cause=exc) from exc

    async def list_by_user(self, user_id: UUID) -> list[StatusPage]:
        try:
            result = await self.db.scalars(
                select(StatusPageModel)
                .where(StatusPageModel.user_id == user_id)
                .order_by(
                    StatusPageModel.created_at.desc(),
                    StatusPageModel.id.desc(),
                )
            )
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to list status pages", cause=exc) from exc

    async def update(
        self, page_id: UUID, **fields: object
    ) -> StatusPage | None:
        try:
            model = await self.db.get(StatusPageModel, page_id)
            if model is None:
                return None
            for key, value in fields.items():
                if hasattr(model, key):
                    setattr(model, key, value)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to update status page", cause=exc) from exc

    async def delete(self, page_id: UUID) -> bool:
        try:
            result = await self.db.execute(
                delete(StatusPageModel).where(StatusPageModel.id == page_id)
            )
            await self.db.flush()
            return int(result.rowcount or 0) > 0
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to delete status page", cause=exc) from exc

    async def slug_exists(
        self, slug: str, *, exclude_page_id: UUID | None = None
    ) -> bool:
        try:
            stmt = select(StatusPageModel.id).where(StatusPageModel.slug == slug)
            if exclude_page_id is not None:
                stmt = stmt.where(StatusPageModel.id != exclude_page_id)
            value = await self.db.scalar(stmt.limit(1))
            return value is not None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to check status page slug", cause=exc) from exc

    async def add_monitor(self, page_id: UUID, monitor_id: UUID) -> None:
        try:
            model = StatusPageMonitorModel(
                status_page_id=page_id, monitor_id=monitor_id
            )
            self.db.add(model)
            await self.db.flush()
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to attach monitor to status page", cause=exc
            ) from exc

    async def remove_monitor(self, page_id: UUID, monitor_id: UUID) -> bool:
        try:
            result = await self.db.execute(
                delete(StatusPageMonitorModel).where(
                    StatusPageMonitorModel.status_page_id == page_id,
                    StatusPageMonitorModel.monitor_id == monitor_id,
                )
            )
            await self.db.flush()
            return int(result.rowcount or 0) > 0
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to detach monitor from status page", cause=exc
            ) from exc

    async def is_monitor_linked(
        self, page_id: UUID, monitor_id: UUID
    ) -> bool:
        try:
            value = await self.db.scalar(
                select(StatusPageMonitorModel.monitor_id)
                .where(
                    StatusPageMonitorModel.status_page_id == page_id,
                    StatusPageMonitorModel.monitor_id == monitor_id,
                )
                .limit(1)
            )
            return value is not None
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to check status page monitor link", cause=exc
            ) from exc

    async def list_monitor_ids(self, page_id: UUID) -> list[UUID]:
        try:
            result = await self.db.scalars(
                select(StatusPageMonitorModel.monitor_id)
                .where(StatusPageMonitorModel.status_page_id == page_id)
                .order_by(StatusPageMonitorModel.created_at.asc())
            )
            return list(result.all())
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to list status page monitors", cause=exc
            ) from exc

    async def count_by_user_ids(
        self, user_ids: set[UUID]
    ) -> dict[UUID, int]:
        if not user_ids:
            return {}
        try:
            result = await self.db.execute(
                select(StatusPageModel.user_id, func.count(StatusPageModel.id))
                .where(StatusPageModel.user_id.in_(user_ids))
                .group_by(StatusPageModel.user_id)
            )
            return {user_id: int(count) for user_id, count in result.all()}
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to count status pages by user", cause=exc
            ) from exc

    async def list_monitor_ids_for_pages(
        self, page_ids: set[UUID]
    ) -> dict[UUID, list[UUID]]:
        mapping: dict[UUID, list[UUID]] = {page_id: [] for page_id in page_ids}
        if not page_ids:
            return mapping
        try:
            result = await self.db.execute(
                select(
                    StatusPageMonitorModel.status_page_id,
                    StatusPageMonitorModel.monitor_id,
                )
                .where(StatusPageMonitorModel.status_page_id.in_(page_ids))
                .order_by(StatusPageMonitorModel.created_at.asc())
            )
            for row in result.all():
                page_id, monitor_id = row[0], row[1]
                mapping.setdefault(page_id, []).append(monitor_id)
            return mapping
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to list status page monitors", cause=exc
            ) from exc
