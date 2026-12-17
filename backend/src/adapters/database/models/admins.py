from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import JSON, CheckConstraint, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from adapters.database.models.base import Base, TimestampMixin
from adapters.database.types import (
    BOOLEAN_DEFAULT_FALSE,
    STRING_100_UNIQUE,
    UUID_PRIMARY_KEY,
)
from adapters.passwords import Argon2PasswordHasher
from domain.entities import Admin, AdminAuditLog, AdminRefreshToken
from domain.security import TokenManager
from domain.validators import AuthValidator, TextValidator

_hasher = Argon2PasswordHasher()


class AdminModel(TimestampMixin, Base):
    __tablename__ = "admins"
    __table_args__ = (
        CheckConstraint(
            "length(username) >= 2 AND length(username) <= 100",
            name="ck_admins_username_length",
        ),
    )

    id: Mapped[UUID_PRIMARY_KEY]
    username: Mapped[STRING_100_UNIQUE]
    _hashed_password: Mapped[str] = mapped_column("hashed_password", String(255))
    is_owner: Mapped[BOOLEAN_DEFAULT_FALSE]

    refresh_tokens: Mapped[list[AdminRefreshTokenModel]] = relationship(
        "AdminRefreshTokenModel",
        back_populates="admin",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<AdminModel(id={self.id}, username={self.username})>"

    @classmethod
    def create(
        cls, username: str, raw_password: str, is_owner: bool = False
    ) -> AdminModel:
        admin = cls(username=username, is_owner=is_owner)
        admin.password = raw_password
        return admin

    @validates("username")
    def validate_username(self, key: str, value: str) -> str:
        return TextValidator.validate_username(value, field_username="Username")

    @property
    def password(self) -> None:
        raise AttributeError(
            "Password is write-only. Use the setter to set the password."
        )

    @password.setter
    def password(self, raw_password: str) -> None:
        AuthValidator.validate_password_strength(raw_password)
        self._hashed_password = _hasher.hash_password(raw_password)

    def verify_password(self, raw_password: str) -> bool:
        return _hasher.verify_password(raw_password, self._hashed_password)

    def to_entity(self) -> Admin:
        return Admin(
            id=self.id,
            username=self.username,
            is_owner=self.is_owner,
            hashed_password=self._hashed_password,
        )

    @classmethod
    def from_entity(cls, admin: Admin) -> AdminModel:
        model = cls(username=admin.username, is_owner=admin.is_owner)
        if admin.password:
            model.password = admin.password
        elif admin.hashed_password:
            model._hashed_password = admin.hashed_password
        if admin.id is not None:
            model.id = admin.id
        return model

    def needs_rehash(self) -> bool:
        return _hasher.needs_rehash(self._hashed_password)

    def verify_and_maybe_rehash(self, raw_password: str) -> bool:
        is_valid = _hasher.verify_password(raw_password, self._hashed_password)
        if is_valid and _hasher.needs_rehash(self._hashed_password):
            self._hashed_password = _hasher.hash_password(raw_password)
        return is_valid


class AdminAuditLogModel(Base):
    __tablename__ = "admin_audit_logs"

    id: Mapped[UUID_PRIMARY_KEY]
    admin_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("admins.id", ondelete="SET NULL"), nullable=True, index=True
    )
    admin_username: Mapped[str] = mapped_column(String(100))
    action: Mapped[str] = mapped_column(String(100), index=True)
    target_type: Mapped[str | None] = mapped_column(String(50), nullable=True)
    target_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    payload: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default="CURRENT_TIMESTAMP",
    )

    def to_entity(self) -> AdminAuditLog:
        return AdminAuditLog(
            id=self.id,
            admin_id=self.admin_id,
            admin_username=self.admin_username,
            action=self.action,
            target_type=self.target_type,
            target_id=self.target_id,
            payload=self.payload,
            ip_address=self.ip_address,
            created_at=self.created_at,
        )

    @classmethod
    def from_entity(cls, entry: AdminAuditLog) -> AdminAuditLogModel:
        return cls(
            id=entry.id,
            admin_id=entry.admin_id,
            admin_username=entry.admin_username,
            action=entry.action,
            target_type=entry.target_type,
            target_id=entry.target_id,
            payload=entry.payload,
            ip_address=entry.ip_address,
            created_at=entry.created_at,
        )


class AdminRefreshTokenModel(Base):
    __tablename__ = "admin_refresh_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    _hashed_token: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC) + timedelta(days=1),
    )
    admin_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("admins.id", ondelete="CASCADE"), index=True
    )

    admin: Mapped[AdminModel] = relationship(
        "AdminModel", back_populates="refresh_tokens"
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
        cls, admin_id: uuid.UUID, days_valid: int, token: str
    ) -> AdminRefreshTokenModel:
        expires_at = datetime.now(UTC) + timedelta(days=days_valid)
        instance = cls(admin_id=admin_id, expires_at=expires_at)
        instance.token = token
        return instance

    def __repr__(self) -> str:
        return f"<AdminRefreshTokenModel(id={self.id}, expires_at={self.expires_at})>"

    def to_entity(self) -> AdminRefreshToken:
        return AdminRefreshToken(
            id=self.id,
            admin_id=self.admin_id,
            expires_at=self.expires_at,
        )
