from abc import ABC, abstractmethod
from uuid import UUID

from domain.entities import User


class AdminUserServiceInterface(ABC):
    @abstractmethod
    async def list_users(
        self,
        skip: int = 0,
        limit: int = 100,
        search: str | None = None,
        language_code: str | None = None,
        is_blocked: bool | None = None,
        sort_by: str | None = None,
        sort_order: str = "desc",
    ) -> list[User]: ...

    @abstractmethod
    async def count_users(
        self,
        search: str | None = None,
        language_code: str | None = None,
        is_blocked: bool | None = None,
    ) -> int: ...

    @abstractmethod
    async def get_user(self, user_id: UUID) -> User: ...

    @abstractmethod
    async def update_user(
        self, user_id: UUID, data: dict, actor: str = ""
    ) -> User: ...

    @abstractmethod
    async def delete_user(self, user_id: UUID) -> None: ...
