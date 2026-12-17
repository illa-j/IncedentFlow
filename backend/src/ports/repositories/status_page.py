from abc import ABC, abstractmethod
from uuid import UUID

from domain.entities.status_page import StatusPage


class StatusPageRepositoryInterface(ABC):
    @abstractmethod
    async def create(self, page: StatusPage) -> StatusPage: ...

    @abstractmethod
    async def find_by_id(self, page_id: UUID) -> StatusPage | None: ...

    @abstractmethod
    async def find_by_user_and_id(
        self, user_id: UUID, page_id: UUID
    ) -> StatusPage | None: ...

    @abstractmethod
    async def find_by_slug(self, slug: str) -> StatusPage | None: ...

    @abstractmethod
    async def list_by_user(self, user_id: UUID) -> list[StatusPage]: ...

    @abstractmethod
    async def update(self, page_id: UUID, **fields: object) -> StatusPage | None: ...

    @abstractmethod
    async def delete(self, page_id: UUID) -> bool: ...

    @abstractmethod
    async def slug_exists(
        self, slug: str, *, exclude_page_id: UUID | None = None
    ) -> bool: ...

    @abstractmethod
    async def add_monitor(self, page_id: UUID, monitor_id: UUID) -> None: ...

    @abstractmethod
    async def remove_monitor(self, page_id: UUID, monitor_id: UUID) -> bool: ...

    @abstractmethod
    async def is_monitor_linked(
        self, page_id: UUID, monitor_id: UUID
    ) -> bool: ...

    @abstractmethod
    async def list_monitor_ids(self, page_id: UUID) -> list[UUID]: ...

    @abstractmethod
    async def list_monitor_ids_for_pages(
        self, page_ids: set[UUID]
    ) -> dict[UUID, list[UUID]]: ...

    @abstractmethod
    async def count_by_user_ids(
        self, user_ids: set[UUID]
    ) -> dict[UUID, int]: ...
