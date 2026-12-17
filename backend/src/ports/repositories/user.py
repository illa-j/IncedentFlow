from abc import abstractmethod
from uuid import UUID

from domain.entities import User
from ports.repositories.crud import CrudRepositoryInterface


class UserRepositoryInterface(CrudRepositoryInterface[User]):
    @abstractmethod
    async def find_by_telegram_id(self, telegram_id: int) -> User | None: ...

    @abstractmethod
    async def find_by_google_sub(self, google_sub: str) -> User | None: ...

    @abstractmethod
    async def find_by_id(self, user_id: UUID) -> User | None: ...

    @abstractmethod
    async def find_by_ids(self, user_ids: set[UUID]) -> list[User]: ...

    @abstractmethod
    async def update_by_telegram_id(
        self, telegram_id: int, **fields: object
    ) -> User | None: ...

    @abstractmethod
    async def update_by_id(
        self, user_id: UUID, **fields: object
    ) -> User | None: ...

    @abstractmethod
    async def delete_by_id(self, user_id: UUID) -> bool: ...

    @abstractmethod
    async def search(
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
    async def count_search(
        self,
        search: str | None = None,
        language_code: str | None = None,
        is_blocked: bool | None = None,
    ) -> int: ...
