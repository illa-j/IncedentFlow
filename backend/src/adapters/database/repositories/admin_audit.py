from __future__ import annotations

from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import AdminAuditLogModel
from domain.entities.admin import AdminAuditLog
from domain.exceptions import DatabaseError
from ports.repositories.admin_audit import AdminAuditRepositoryInterface


class AdminAuditRepository(AdminAuditRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def create(self, entry: AdminAuditLog) -> AdminAuditLog:
        try:
            model = AdminAuditLogModel.from_entity(entry)
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to create audit log", cause=exc) from exc

    @staticmethod
    def _filters(
        *,
        admin_username: str | None = None,
        action: str | None = None,
        target_type: str | None = None,
        target_id: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> list[object]:
        filters: list[object] = []
        if admin_username:
            filters.append(
                AdminAuditLogModel.admin_username.ilike(
                    f"%{admin_username.strip()}%"
                )
            )
        if action:
            filters.append(AdminAuditLogModel.action == action.strip())
        if target_type:
            filters.append(AdminAuditLogModel.target_type == target_type.strip())
        if target_id:
            filters.append(AdminAuditLogModel.target_id == target_id.strip())
        if date_from is not None:
            filters.append(AdminAuditLogModel.created_at >= date_from)
        if date_to is not None:
            filters.append(AdminAuditLogModel.created_at <= date_to)
        return filters

    async def list_entries(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        admin_username: str | None = None,
        action: str | None = None,
        target_type: str | None = None,
        target_id: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> list[AdminAuditLog]:
        try:
            stmt = select(AdminAuditLogModel)
            filters = self._filters(
                admin_username=admin_username,
                action=action,
                target_type=target_type,
                target_id=target_id,
                date_from=date_from,
                date_to=date_to,
            )
            if filters:
                stmt = stmt.where(*filters)
            stmt = (
                stmt.order_by(
                    AdminAuditLogModel.created_at.desc(),
                    AdminAuditLogModel.id.desc(),
                )
                .offset(skip)
                .limit(limit)
            )
            result = await self.db.scalars(stmt)
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to list audit log", cause=exc) from exc

    async def count_entries(
        self,
        *,
        admin_username: str | None = None,
        action: str | None = None,
        target_type: str | None = None,
        target_id: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> int:
        try:
            stmt = select(func.count()).select_from(AdminAuditLogModel)
            filters = self._filters(
                admin_username=admin_username,
                action=action,
                target_type=target_type,
                target_id=target_id,
                date_from=date_from,
                date_to=date_to,
            )
            if filters:
                stmt = stmt.where(*filters)
            return int(await self.db.scalar(stmt) or 0)
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to count audit log", cause=exc) from exc


__all__ = ["AdminAuditRepository"]
