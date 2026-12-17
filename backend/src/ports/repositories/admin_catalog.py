from abc import ABC, abstractmethod
from uuid import UUID

from domain.entities.admin import (
    AdminIncidentItem,
    AdminMonitorItem,
    AdminStatusPageItem,
)
from domain.enums import IncidentSeverity, IncidentStatus, MonitorStatus


class AdminCatalogRepositoryInterface(ABC):
    @abstractmethod
    async def list_monitors(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        status: MonitorStatus | None = None,
        user_id: UUID | None = None,
        search: str | None = None,
    ) -> tuple[list[AdminMonitorItem], int]: ...

    @abstractmethod
    async def list_incidents(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        status: IncidentStatus | None = None,
        severity: IncidentSeverity | None = None,
        user_id: UUID | None = None,
        search: str | None = None,
    ) -> tuple[list[AdminIncidentItem], int]: ...

    @abstractmethod
    async def list_status_pages(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        user_id: UUID | None = None,
        is_public: bool | None = None,
        search: str | None = None,
    ) -> tuple[list[AdminStatusPageItem], int]: ...
