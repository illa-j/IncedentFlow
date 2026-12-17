from __future__ import annotations

from uuid import UUID

from domain.entities.admin import (
    AdminIncidentItem,
    AdminMonitorItem,
    AdminStatusPageItem,
)
from domain.enums import IncidentSeverity, IncidentStatus, MonitorStatus
from ports.repositories.admin_catalog import AdminCatalogRepositoryInterface


class AdminCatalogService:
    def __init__(self, repo: AdminCatalogRepositoryInterface) -> None:
        self.repo = repo

    async def list_monitors(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        status: MonitorStatus | None = None,
        user_id: UUID | None = None,
        search: str | None = None,
    ) -> tuple[list[AdminMonitorItem], int]:
        return await self.repo.list_monitors(
            skip=skip,
            limit=limit,
            status=status,
            user_id=user_id,
            search=search,
        )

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
        return await self.repo.list_incidents(
            skip=skip,
            limit=limit,
            status=status,
            severity=severity,
            user_id=user_id,
            search=search,
        )

    async def list_status_pages(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        user_id: UUID | None = None,
        is_public: bool | None = None,
        search: str | None = None,
    ) -> tuple[list[AdminStatusPageItem], int]:
        return await self.repo.list_status_pages(
            skip=skip,
            limit=limit,
            user_id=user_id,
            is_public=is_public,
            search=search,
        )
