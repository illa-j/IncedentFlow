from abc import ABC, abstractmethod
from datetime import datetime

from domain.entities.admin import AdminAuditLog


class AdminAuditRepositoryInterface(ABC):
    @abstractmethod
    async def create(self, entry: AdminAuditLog) -> AdminAuditLog: ...

    @abstractmethod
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
    ) -> list[AdminAuditLog]: ...

    @abstractmethod
    async def count_entries(
        self,
        *,
        admin_username: str | None = None,
        action: str | None = None,
        target_type: str | None = None,
        target_id: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> int: ...


class AdminDashboardRepositoryInterface(ABC):
    @abstractmethod
    async def get_overview(self, now: datetime) -> object: ...
