from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from adapters.database.models.base import Base, TimestampMixin
from adapters.database.types import (
    BIGINT_UNIQUE_NULLABLE,
    BOOLEAN_DEFAULT_FALSE,
    STRING_10_NULLABLE,
    STRING_255,
    STRING_255_NULLABLE,
    STRING_512_NULLABLE,
    TIMESTAMP_TZ_NULLABLE,
    UUID_PRIMARY_KEY,
)
from domain.entities import User, UserRefreshToken
from domain.security import TokenManager


class UserModel(TimestampMixin, Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "telegram_id IS NOT NULL OR google_sub IS NOT NULL",
            name="ck_users_sign_in_method",
        ),
    )

    id: Mapped[UUID_PRIMARY_KEY]

    telegram_id: Mapped[BIGINT_UNIQUE_NULLABLE]
    google_sub: Mapped[str | None] = mapped_column(
        String(255), unique=True, index=True, nullable=True
    )
    google_email: Mapped[str | None] = mapped_column(
        String(320), index=True, nullable=True
    )

    username: Mapped[STRING_255_NULLABLE]
    first_name: Mapped[STRING_255]
    last_name: Mapped[STRING_255_NULLABLE]
    language_code: Mapped[STRING_10_NULLABLE]
    photo_url: Mapped[STRING_512_NULLABLE]

    is_blocked: Mapped[BOOLEAN_DEFAULT_FALSE]
    telegram_alerts_disabled: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false"
    )
    last_active_at: Mapped[TIMESTAMP_TZ_NULLABLE]

    refresh_tokens: Mapped[list[UserRefreshTokenModel]] = relationship(
        "UserRefreshTokenModel", back_populates="user", cascade="all, delete-orphan"
    )

    def to_entity(self) -> User:
        return User(
            id=self.id,
            telegram_id=self.telegram_id,
            username=self.username,
            first_name=self.first_name,
            last_name=self.last_name,
            language_code=self.language_code,
            photo_url=self.photo_url,
            is_blocked=self.is_blocked,
            registered_at=self.created_at,
            last_active_at=self.last_active_at,
            google_sub=self.google_sub,
            google_email=self.google_email,
            telegram_alerts_disabled=self.telegram_alerts_disabled,
        )

    @classmethod
    def from_entity(cls, user: User) -> UserModel:
        return cls(
            id=user.id,
            telegram_id=user.telegram_id,
            username=user.username,
            first_name=user.first_name,
            last_name=user.last_name,
            language_code=user.language_code,
            photo_url=user.photo_url,
            is_blocked=user.is_blocked,
            last_active_at=user.last_active_at,
            google_sub=user.google_sub,
            google_email=user.google_email,
            telegram_alerts_disabled=user.telegram_alerts_disabled,
        )


class UserRefreshTokenModel(Base):
    __tablename__ = "user_refresh_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    _hashed_token: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC) + timedelta(days=1),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )

    user: Mapped[UserModel] = relationship(
        "UserModel", back_populates="refresh_tokens"
    )

    @property
    def token(self) -> str:
        raise AttributeError("Token is write-only. Use the setter to set the token.")

    @token.setter
    def token(self, value: str) -> None:
        self._hashed_token = TokenManager.hash_token(value)

    def verify_token(self, plain_token: str) -> bool:
        return TokenManager.verify_token(plain_token, self._hashed_token)

    @classmethod
    def create(
        cls, user_id: uuid.UUID, days_valid: int, token: str
    ) -> UserRefreshTokenModel:
        expires_at = datetime.now(UTC) + timedelta(days=days_valid)
        instance = cls(user_id=user_id, expires_at=expires_at)
        instance.token = token
        return instance

    def __repr__(self) -> str:
        return f"<UserRefreshTokenModel(id={self.id}, expires_at={self.expires_at})>"

    def to_entity(self) -> UserRefreshToken:
        return UserRefreshToken(
            id=self.id,
            user_id=self.user_id,
            expires_at=self.expires_at,
        )
