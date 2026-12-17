from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any
from uuid import UUID

from domain.entities.telegram import TelegramChat, TelegramLinkToken


class TelegramBotApiInterface(ABC):
    @abstractmethod
    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> int | None: ...

    @abstractmethod
    async def edit_message_text(
        self,
        chat_id: int,
        message_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> None: ...

    @abstractmethod
    async def answer_callback_query(
        self,
        callback_query_id: str,
        *,
        text: str | None = None,
        show_alert: bool = False,
    ) -> None: ...

    @abstractmethod
    async def get_updates(
        self,
        offset: int,
        timeout: int,
        allowed_updates: list[str] | None = None,
    ) -> list[dict[str, Any]]: ...

    @abstractmethod
    async def delete_webhook(
        self, drop_pending_updates: bool = False
    ) -> bool: ...

    @abstractmethod
    async def get_webhook_info(self) -> dict[str, Any]: ...

    @abstractmethod
    async def set_my_commands(
        self, commands: list[dict[str, str]]
    ) -> bool: ...

    @abstractmethod
    async def create_invoice_link(
        self,
        *,
        title: str,
        description: str,
        payload: str,
        currency: str,
        prices: list[dict[str, object]],
        provider_token: str = "",
        subscription_period: int | None = None,
    ) -> str: ...

    @abstractmethod
    async def answer_pre_checkout_query(
        self,
        pre_checkout_query_id: str,
        *,
        ok: bool,
        error_message: str | None = None,
    ) -> None: ...

    @abstractmethod
    async def refund_star_payment(
        self,
        user_id: int,
        telegram_payment_charge_id: str,
    ) -> bool: ...

    @abstractmethod
    async def get_my_star_balance(self) -> dict[str, Any]: ...

    @abstractmethod
    async def get_star_transactions(
        self, offset: int = 0, limit: int = 100
    ) -> list[dict[str, Any]]: ...

    @abstractmethod
    async def edit_user_star_subscription(
        self,
        user_id: int,
        telegram_payment_charge_id: str,
        *,
        is_canceled: bool,
    ) -> bool: ...


class TelegramLinkServiceInterface(ABC):
    @abstractmethod
    async def get_chat(self, user_id: UUID) -> TelegramChat | None: ...

    @abstractmethod
    async def create_link_token(
        self, user_id: UUID
    ) -> tuple[str, TelegramLinkToken]: ...

    @abstractmethod
    async def set_notifications(
        self, user_id: UUID, enabled: bool
    ) -> TelegramChat: ...

    @abstractmethod
    async def unlink(self, user_id: UUID) -> None: ...

    @abstractmethod
    async def send_test_message(self, user_id: UUID) -> None: ...
