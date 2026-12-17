from abc import ABC, abstractmethod
from datetime import datetime
from uuid import UUID

from domain.entities import GoogleAccountData, TokenResponse, User


class UserServiceInterface(ABC):
    @abstractmethod
    async def login_via_telegram(
        self, data: dict, bot_tokens: list[str]
    ) -> TokenResponse: ...

    @abstractmethod
    async def login_via_webapp(
        self, init_data: str, bot_tokens: list[str]
    ) -> TokenResponse: ...

    @abstractmethod
    async def login_via_google(
        self, account: GoogleAccountData
    ) -> TokenResponse: ...

    @abstractmethod
    async def refresh(self, refresh_token: str) -> TokenResponse: ...

    @abstractmethod
    async def logout(self, refresh_token: str) -> None: ...

    @abstractmethod
    async def link_telegram(
        self, user_id: UUID, data: dict, bot_tokens: list[str]
    ) -> User: ...

    @abstractmethod
    async def link_google(self, user_id: UUID, account: GoogleAccountData) -> User: ...

    @abstractmethod
    async def unlink_telegram(self, user_id: UUID) -> User: ...

    @abstractmethod
    async def unlink_google(self, user_id: UUID) -> User: ...

    @abstractmethod
    async def delete_account(self, user_id: UUID) -> None: ...

    @abstractmethod
    async def get_user(self, user_id: UUID) -> User: ...

    @abstractmethod
    async def get_user_by_telegram_id(self, telegram_id: int) -> User | None: ...

    @abstractmethod
    async def update_last_active(
        self, telegram_id: int, now: datetime | None = None
    ) -> None: ...

    @abstractmethod
    async def update_last_active_by_id(
        self, user_id: UUID, now: datetime | None = None
    ) -> None: ...
