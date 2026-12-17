from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column

from adapters.database.models.base import Base
from adapters.database.types import UUID_PRIMARY_KEY
from domain.entities.telegram import TelegramChat, TelegramLinkToken


class TelegramChatModel(Base):
    __tablename__ = "telegram_chats"

    id: Mapped[UUID_PRIMARY_KEY]
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    chat_id: Mapped[int] = mapped_column(BigInteger, unique=True)
    telegram_user_id: Mapped[int] = mapped_column(BigInteger)
    username: Mapped[str | None] = mapped_column(String(64), nullable=True)
    first_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    notifications_enabled: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default="true"
    )
    linked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default="CURRENT_TIMESTAMP",
    )
    last_seen_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    def to_entity(self) -> TelegramChat:
        return TelegramChat(
            id=self.id,
            user_id=self.user_id,
            chat_id=self.chat_id,
            telegram_user_id=self.telegram_user_id,
            username=self.username,
            first_name=self.first_name,
            notifications_enabled=self.notifications_enabled,
            linked_at=self.linked_at,
            last_seen_at=self.last_seen_at,
        )

    @classmethod
    def from_entity(cls, chat: TelegramChat) -> TelegramChatModel:
        return cls(
            id=chat.id,
            user_id=chat.user_id,
            chat_id=chat.chat_id,
            telegram_user_id=chat.telegram_user_id,
            username=chat.username,
            first_name=chat.first_name,
            notifications_enabled=chat.notifications_enabled,
            linked_at=chat.linked_at,
            last_seen_at=chat.last_seen_at,
        )


class TelegramLinkTokenModel(Base):
    __tablename__ = "telegram_link_tokens"
    __table_args__ = (
        Index("ix_telegram_link_tokens_expires_at", "expires_at"),
    )

    id: Mapped[UUID_PRIMARY_KEY]
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default="CURRENT_TIMESTAMP",
    )

    def to_entity(self) -> TelegramLinkToken:
        return TelegramLinkToken(
            id=self.id,
            user_id=self.user_id,
            token_hash=self.token_hash,
            expires_at=self.expires_at,
            used_at=self.used_at,
            created_at=self.created_at,
        )

    @classmethod
    def from_entity(cls, token: TelegramLinkToken) -> TelegramLinkTokenModel:
        return cls(
            id=token.id,
            user_id=token.user_id,
            token_hash=token.token_hash,
            expires_at=token.expires_at,
            used_at=token.used_at,
            created_at=token.created_at,
        )
