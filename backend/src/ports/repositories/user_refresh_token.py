from abc import ABC, abstractmethod
from uuid import UUID

from domain.entities import UserRefreshToken


class UserRefreshTokenRepositoryInterface(ABC):
    @abstractmethod
    async def save(self, user_id: UUID, token: str) -> None: ...

    @abstractmethod
    async def find_by_token(self, token: str) -> UserRefreshToken | None: ...

    @abstractmethod
    async def delete_by_token(self, token: str) -> bool: ...

    @abstractmethod
    async def delete_by_user_id(self, user_id: UUID) -> bool: ...
