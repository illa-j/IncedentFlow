from abc import ABC, abstractmethod
from datetime import datetime
from uuid import UUID

from domain.entities.telegram import TelegramChat, TelegramLinkToken


class TelegramChatRepositoryInterface(ABC):
    @abstractmethod
    async def find_by_user_id(self, user_id: UUID) -> TelegramChat | None: ...

    @abstractmethod
    async def find_by_chat_id(self, chat_id: int) -> TelegramChat | None: ...

    @abstractmethod
    async def find_by_user_ids(
        self, user_ids: set[UUID]
    ) -> dict[UUID, TelegramChat]: ...

    @abstractmethod
    async def replace_for_user(
        self,
        *,
        user_id: UUID,
        chat_id: int,
        telegram_user_id: int,
        username: str | None,
        first_name: str | None,
        linked_at: datetime,
        notifications_enabled: bool = True,
    ) -> TelegramChat: ...

    @abstractmethod
    async def set_notifications_by_user_id(
        self, user_id: UUID, enabled: bool
    ) -> TelegramChat | None: ...

    @abstractmethod
    async def touch_last_seen(self, chat_id: int, at: datetime) -> None: ...

    @abstractmethod
    async def delete_by_chat_id(self, chat_id: int) -> bool: ...

    @abstractmethod
    async def delete_by_user_id(self, user_id: UUID) -> bool: ...


class TelegramLinkTokenRepositoryInterface(ABC):
    @abstractmethod
    async def create(self, token: TelegramLinkToken) -> TelegramLinkToken: ...

    @abstractmethod
    async def find_valid_by_hash(
        self, token_hash: str, now: datetime
    ) -> TelegramLinkToken | None: ...

    @abstractmethod
    async def consume(self, token_id: UUID, now: datetime) -> bool: ...

    @abstractmethod
    async def delete_expired(self, now: datetime) -> int: ...
