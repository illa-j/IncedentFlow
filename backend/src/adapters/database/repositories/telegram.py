from __future__ import annotations

import uuid
from datetime import datetime
from uuid import UUID

from sqlalchemy import delete, select, update
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import TelegramChatModel, TelegramLinkTokenModel
from domain.entities.telegram import TelegramChat, TelegramLinkToken
from domain.exceptions import DatabaseError
from ports.repositories import (
    TelegramChatRepositoryInterface,
    TelegramLinkTokenRepositoryInterface,
)


class TelegramChatRepository(TelegramChatRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def find_by_user_id(self, user_id: UUID) -> TelegramChat | None:
        try:
            model = await self.db.scalar(
                select(TelegramChatModel).where(
                    TelegramChatModel.user_id == user_id
                )
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to find Telegram chat by user", cause=exc
            ) from exc

    async def find_by_chat_id(self, chat_id: int) -> TelegramChat | None:
        try:
            model = await self.db.scalar(
                select(TelegramChatModel).where(
                    TelegramChatModel.chat_id == chat_id
                )
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to find Telegram chat by chat id", cause=exc
            ) from exc

    async def find_by_user_ids(
        self, user_ids: set[UUID]
    ) -> dict[UUID, TelegramChat]:
        if not user_ids:
            return {}
        try:
            result = await self.db.scalars(
                select(TelegramChatModel).where(
                    TelegramChatModel.user_id.in_(user_ids)
                )
            )
            return {
                model.user_id: model.to_entity() for model in result.all()
            }
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to find Telegram chats by users", cause=exc
            ) from exc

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
    ) -> TelegramChat:
        try:
            await self.db.execute(
                delete(TelegramChatModel).where(
                    (TelegramChatModel.user_id == user_id)
                    | (TelegramChatModel.chat_id == chat_id)
                )
            )
            await self.db.flush()
            model = TelegramChatModel(
                id=uuid.uuid7(),
                user_id=user_id,
                chat_id=chat_id,
                telegram_user_id=telegram_user_id,
                username=username,
                first_name=first_name,
                notifications_enabled=notifications_enabled,
                linked_at=linked_at,
                last_seen_at=linked_at,
            )
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to link Telegram chat", cause=exc
            ) from exc

    async def set_notifications_by_user_id(
        self, user_id: UUID, enabled: bool
    ) -> TelegramChat | None:
        try:
            model = await self.db.scalar(
                select(TelegramChatModel).where(
                    TelegramChatModel.user_id == user_id
                )
            )
            if model is None:
                return None
            model.notifications_enabled = enabled
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to update Telegram notifications", cause=exc
            ) from exc

    async def touch_last_seen(self, chat_id: int, at: datetime) -> None:
        try:
            await self.db.execute(
                update(TelegramChatModel)
                .where(TelegramChatModel.chat_id == chat_id)
                .values(last_seen_at=at)
            )
            await self.db.flush()
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to update Telegram chat activity", cause=exc
            ) from exc

    async def delete_by_chat_id(self, chat_id: int) -> bool:
        try:
            result = await self.db.execute(
                delete(TelegramChatModel).where(
                    TelegramChatModel.chat_id == chat_id
                )
            )
            await self.db.flush()
            return int(result.rowcount or 0) > 0
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to unlink Telegram chat", cause=exc
            ) from exc

    async def delete_by_user_id(self, user_id: UUID) -> bool:
        try:
            result = await self.db.execute(
                delete(TelegramChatModel).where(
                    TelegramChatModel.user_id == user_id
                )
            )
            await self.db.flush()
            return int(result.rowcount or 0) > 0
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to unlink Telegram chat", cause=exc
            ) from exc


class TelegramLinkTokenRepository(TelegramLinkTokenRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def create(self, token: TelegramLinkToken) -> TelegramLinkToken:
        try:
            model = TelegramLinkTokenModel.from_entity(token)
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to create Telegram link token", cause=exc
            ) from exc

    async def find_valid_by_hash(
        self, token_hash: str, now: datetime
    ) -> TelegramLinkToken | None:
        try:
            model = await self.db.scalar(
                select(TelegramLinkTokenModel)
                .where(
                    TelegramLinkTokenModel.token_hash == token_hash,
                    TelegramLinkTokenModel.used_at.is_(None),
                    TelegramLinkTokenModel.expires_at > now,
                )
                .limit(1)
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to find Telegram link token", cause=exc
            ) from exc

    async def consume(self, token_id: UUID, now: datetime) -> bool:
        try:
            result = await self.db.execute(
                update(TelegramLinkTokenModel)
                .where(
                    TelegramLinkTokenModel.id == token_id,
                    TelegramLinkTokenModel.used_at.is_(None),
                    TelegramLinkTokenModel.expires_at > now,
                )
                .values(used_at=now)
            )
            await self.db.flush()
            return int(result.rowcount or 0) == 1
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to consume Telegram link token", cause=exc
            ) from exc

    async def delete_expired(self, now: datetime) -> int:
        try:
            result = await self.db.execute(
                delete(TelegramLinkTokenModel).where(
                    TelegramLinkTokenModel.expires_at <= now
                )
            )
            await self.db.flush()
            return int(result.rowcount or 0)
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to cleanup Telegram link tokens", cause=exc
            ) from exc
