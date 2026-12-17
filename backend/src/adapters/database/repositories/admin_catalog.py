from __future__ import annotations

from uuid import UUID

from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import (
    IncidentModel,
    MonitorModel,
    StatusPageModel,
    StatusPageMonitorModel,
    UserModel,
)
from domain.entities.admin import (
    AdminIncidentItem,
    AdminMonitorItem,
    AdminStatusPageItem,
)
from domain.enums import IncidentSeverity, IncidentStatus, MonitorStatus
from domain.exceptions import DatabaseError
from ports.repositories.admin_catalog import AdminCatalogRepositoryInterface


class AdminCatalogRepository(AdminCatalogRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def list_monitors(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        status: MonitorStatus | None = None,
        user_id: UUID | None = None,
        search: str | None = None,
    ) -> tuple[list[AdminMonitorItem], int]:
        try:
            filters: list[object] = []
            if status is not None:
                filters.append(MonitorModel.status == status.value)
            if user_id is not None:
                filters.append(MonitorModel.user_id == user_id)
            if search and search.strip():
                pattern = f"%{search.strip()}%"
                filters.append(
                    or_(
                        MonitorModel.name.ilike(pattern),
                        MonitorModel.url.ilike(pattern),
                        UserModel.username.ilike(pattern),
                        UserModel.first_name.ilike(pattern),
                        cast(UserModel.telegram_id, String).ilike(pattern),
                    )
                )
            stmt = select(MonitorModel, UserModel).join(
                UserModel, MonitorModel.user_id == UserModel.id
            )
            count_stmt = (
                select(func.count())
                .select_from(MonitorModel)
                .join(UserModel, MonitorModel.user_id == UserModel.id)
            )
            if filters:
                stmt = stmt.where(*filters)
                count_stmt = count_stmt.where(*filters)
            stmt = (
                stmt.order_by(MonitorModel.created_at.desc(), MonitorModel.id.desc())
                .offset(skip)
                .limit(limit)
            )
            rows = await self.db.execute(stmt)
            items = [
                AdminMonitorItem(
                    monitor=monitor.to_entity(), owner=user.to_entity()
                )
                for monitor, user in rows.all()
            ]
            total = int(await self.db.scalar(count_stmt) or 0)
            return items, total
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to list admin monitors", cause=exc
            ) from exc

    async def list_incidents(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        status: IncidentStatus | None = None,
        severity: IncidentSeverity | None = None,
        user_id: UUID | None = None,
        search: str | None = None,
    ) -> tuple[list[AdminIncidentItem], int]:
        try:
            filters: list[object] = []
            if status is not None:
                filters.append(IncidentModel.status == status.value)
            if severity is not None:
                filters.append(IncidentModel.severity == severity.value)
            if user_id is not None:
                filters.append(MonitorModel.user_id == user_id)
            if search and search.strip():
                pattern = f"%{search.strip()}%"
                filters.append(
                    or_(
                        IncidentModel.title.ilike(pattern),
                        MonitorModel.name.ilike(pattern),
                        UserModel.username.ilike(pattern),
                        UserModel.first_name.ilike(pattern),
                        cast(UserModel.telegram_id, String).ilike(pattern),
                    )
                )
            stmt = (
                select(IncidentModel, MonitorModel, UserModel)
                .join(MonitorModel, IncidentModel.monitor_id == MonitorModel.id)
                .join(UserModel, MonitorModel.user_id == UserModel.id)
            )
            count_stmt = (
                select(func.count())
                .select_from(IncidentModel)
                .join(MonitorModel, IncidentModel.monitor_id == MonitorModel.id)
                .join(UserModel, MonitorModel.user_id == UserModel.id)
            )
            if filters:
                stmt = stmt.where(*filters)
                count_stmt = count_stmt.where(*filters)
            stmt = (
                stmt.order_by(
                    IncidentModel.started_at.desc(), IncidentModel.id.desc()
                )
                .offset(skip)
                .limit(limit)
            )
            rows = await self.db.execute(stmt)
            items = [
                AdminIncidentItem(
                    incident=incident.to_entity(),
                    monitor=monitor.to_entity() if monitor else None,
                    owner=user.to_entity() if user else None,
                )
                for incident, monitor, user in rows.all()
            ]
            total = int(await self.db.scalar(count_stmt) or 0)
            return items, total
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to list admin incidents", cause=exc
            ) from exc

    async def list_status_pages(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        user_id: UUID | None = None,
        is_public: bool | None = None,
        search: str | None = None,
    ) -> tuple[list[AdminStatusPageItem], int]:
        try:
            filters: list[object] = []
            if user_id is not None:
                filters.append(StatusPageModel.user_id == user_id)
            if is_public is not None:
                filters.append(StatusPageModel.is_public.is_(is_public))
            if search and search.strip():
                pattern = f"%{search.strip()}%"
                filters.append(
                    or_(
                        StatusPageModel.title.ilike(pattern),
                        StatusPageModel.slug.ilike(pattern),
                        UserModel.username.ilike(pattern),
                        UserModel.first_name.ilike(pattern),
                        cast(UserModel.telegram_id, String).ilike(pattern),
                    )
                )
            count_subquery = (
                select(
                    StatusPageMonitorModel.status_page_id.label("page_id"),
                    func.count(StatusPageMonitorModel.monitor_id).label(
                        "monitor_count"
                    ),
                )
                .group_by(StatusPageMonitorModel.status_page_id)
                .subquery()
            )
            stmt = (
                select(
                    StatusPageModel,
                    UserModel,
                    func.coalesce(count_subquery.c.monitor_count, 0),
                )
                .join(UserModel, StatusPageModel.user_id == UserModel.id)
                .outerjoin(
                    count_subquery,
                    count_subquery.c.page_id == StatusPageModel.id,
                )
            )
            count_stmt = (
                select(func.count())
                .select_from(StatusPageModel)
                .join(UserModel, StatusPageModel.user_id == UserModel.id)
            )
            if filters:
                stmt = stmt.where(*filters)
                count_stmt = count_stmt.where(*filters)
            stmt = (
                stmt.order_by(
                    StatusPageModel.updated_at.desc(), StatusPageModel.id.desc()
                )
                .offset(skip)
                .limit(limit)
            )
            rows = await self.db.execute(stmt)
            items = [
                AdminStatusPageItem(
                    page=page.to_entity(),
                    owner=user.to_entity(),
                    monitor_count=int(monitor_count or 0),
                )
                for page, user, monitor_count in rows.all()
            ]
            total = int(await self.db.scalar(count_stmt) or 0)
            return items, total
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to list admin status pages", cause=exc
            ) from exc
