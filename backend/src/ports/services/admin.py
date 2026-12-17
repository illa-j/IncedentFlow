from abc import ABC, abstractmethod

from domain.entities import Admin, TokenResponse


class AdminServiceInterface(ABC):
    @abstractmethod
    async def login(self, credentials: Admin) -> TokenResponse: ...

    @abstractmethod
    async def refresh(self, refresh_token: str) -> TokenResponse: ...

    @abstractmethod
    async def logout(self, username: str, refresh_token: str) -> bool: ...

    @abstractmethod
    async def change_password(
        self, data: Admin, actor_username: str = ""
    ) -> None: ...

    @abstractmethod
    async def find_by_username(self, username: str) -> Admin | None: ...

    @abstractmethod
    async def create(self, credentials: Admin) -> Admin: ...

    @abstractmethod
    async def list_admins(self, skip: int = 0, limit: int = 100) -> list[Admin]: ...

    @abstractmethod
    async def get_admin(self, admin_id: str) -> Admin: ...

    @abstractmethod
    async def delete_admin(self, admin_id: str) -> None: ...
