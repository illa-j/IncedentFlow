from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

from domain.entities.telegram import TelegramChat, TelegramLinkToken
from domain.exceptions import (
    TelegramChatNotFoundError,
    UserNotFoundError,
)
from domain.security import TokenManager
from ports.repositories import (
    TelegramChatRepositoryInterface,
    TelegramLinkTokenRepositoryInterface,
    UserRepositoryInterface,
)
from ports.services import (
    TelegramLinkServiceInterface,
    TelegramNotifierInterface,
)


class TelegramLinkService(TelegramLinkServiceInterface):
    def __init__(
        self,
        chat_repo: TelegramChatRepositoryInterface,
        link_token_repo: TelegramLinkTokenRepositoryInterface,
        user_repo: UserRepositoryInterface,
        notifier: TelegramNotifierInterface,
        *,
        token_ttl_minutes: int = 10,
    ) -> None:
        self.chat_repo = chat_repo
        self.link_token_repo = link_token_repo
        self.user_repo = user_repo
        self.notifier = notifier
        self.token_ttl_minutes = token_ttl_minutes

    async def get_chat(self, user_id: uuid.UUID) -> TelegramChat | None:
        return await self.chat_repo.find_by_user_id(user_id)

    async def create_link_token(
        self, user_id: uuid.UUID
    ) -> tuple[str, TelegramLinkToken]:
        user = await self.user_repo.find_by_id(user_id)
        if user is None:
            raise UserNotFoundError
        raw_token = TokenManager.generate_secure_token(32)
        now = datetime.now(UTC)
        token = await self.link_token_repo.create(
            TelegramLinkToken(
                id=uuid.uuid7(),
                user_id=user_id,
                token_hash=TokenManager.hash_token(raw_token),
                expires_at=now + timedelta(minutes=self.token_ttl_minutes),
                used_at=None,
                created_at=now,
            )
        )
        return raw_token, token

    async def set_notifications(
        self, user_id: uuid.UUID, enabled: bool
    ) -> TelegramChat:
        updated = await self.chat_repo.set_notifications_by_user_id(
            user_id, enabled
        )
        if updated is None:
            raise TelegramChatNotFoundError
        return updated

    async def unlink(self, user_id: uuid.UUID) -> None:
        deleted = await self.chat_repo.delete_by_user_id(user_id)
        if not deleted:
            raise TelegramChatNotFoundError
        await self.user_repo.update_by_id(
            user_id, telegram_alerts_disabled=True
        )

    async def send_test_message(self, user_id: uuid.UUID) -> None:
        chat = await self.chat_repo.find_by_user_id(user_id)
        if chat is None:
            raise TelegramChatNotFoundError
        await self.notifier.send_message(
            chat.chat_id,
            "✅ IncidentFlow test alert — Telegram notifications are working.",
        )
