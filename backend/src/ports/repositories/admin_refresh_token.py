from abc import ABC, abstractmethod
from uuid import UUID

from domain.entities import AdminRefreshToken


class AdminRefreshTokenRepositoryInterface(ABC):
    @abstractmethod
    async def save(self, admin_id: UUID, token: str) -> None: ...

    @abstractmethod
    async def find_by_token(self, token: str) -> AdminRefreshToken | None: ...

    @abstractmethod
    async def delete_by_token(self, token: str) -> bool: ...

    @abstractmethod
    async def delete_by_admin_id(self, admin_id: UUID) -> bool: ...
