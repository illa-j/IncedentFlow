from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, computed_field


class TelegramLoginSchema(BaseModel):
    id: int = Field(
        gt=0,
        le=10_000_000_000,
        description="Telegram user ID",
        examples=[123456789],
    )
    first_name: str = Field(
        min_length=1,
        max_length=64,
        description="Telegram first name",
        examples=["Pavlo"],
    )
    last_name: str | None = Field(
        default=None,
        max_length=64,
        description="Telegram last name",
        examples=["Ivanov"],
    )
    username: str | None = Field(
        default=None,
        min_length=5,
        max_length=32,
        pattern=r"^[A-Za-z0-9_]+$",
        description="Telegram username without @",
        examples=["incidentflow_user"],
    )
    photo_url: str | None = Field(
        default=None,
        max_length=512,
        pattern=r"^https://.*$",
        description="Telegram avatar URL (https)",
        examples=["https://t.me/i/userpic/320/test.jpg"],
    )
    auth_date: int = Field(
        ge=0,
        description="Unix timestamp from Telegram (seconds)",
        examples=[1700000000],
    )
    hash: str = Field(
        min_length=64,
        max_length=64,
        pattern=r"^[a-fA-F0-9]{64}$",
        description="HMAC-SHA256 hex hash from Telegram",
        examples=["a" * 64],
    )


class TelegramSignInSchema(TelegramLoginSchema):
    """Website sign-in payload (same signed fields as the widget)."""


class MiniAppLoginSchema(BaseModel):
    init_data: str = Field(
        min_length=1,
        max_length=8192,
        description="Raw initData string from the Telegram MiniApp SDK",
    )


class MiniAppTokenPairSchema(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequestSchema(BaseModel):
    refresh_token: str | None = Field(
        default=None,
        max_length=4096,
        description="Refresh token when cookies are not available (MiniApp iframe)",
    )


class GoogleLoginSchema(BaseModel):
    credential: str = Field(
        min_length=10,
        max_length=4096,
        description="Google ID token (GIS credential)",
    )


class UserSchema(BaseModel):
    id: UUID = Field(
        description="User ID", examples=["123e4567-e89b-12d3-a456-426614174000"]
    )
    telegram_id: int | None = Field(
        default=None,
        description="Telegram ID (null — not linked)",
        examples=[123456789],
    )
    google_email: str | None = Field(
        default=None,
        description="Linked Google email (null — not linked)",
        examples=["user@gmail.com"],
    )
    google_sub: str | None = Field(default=None, exclude=True)
    username: str | None = Field(
        default=None,
        max_length=255,
        description="Telegram username",
        examples=["incidentflow_user"],
    )
    first_name: str = Field(
        min_length=1, max_length=255, description="First name", examples=["Pavlo"]
    )
    last_name: str | None = Field(
        default=None, max_length=255, description="Last name", examples=["Ivanov"]
    )
    language_code: str | None = Field(
        default=None, max_length=10, description="Language code", examples=["uk"]
    )
    photo_url: str | None = Field(
        default=None,
        max_length=512,
        description="Avatar URL",
        examples=["https://t.me/i/userpic/320/test.jpg"],
    )
    is_blocked: bool = Field(default=False, description="Is blocked", examples=[False])
    registered_at: datetime | None = Field(default=None, description="Registered at")
    last_active_at: datetime | None = Field(default=None, description="Last active at")

    model_config = {"from_attributes": True}

    @computed_field(description="Whether Telegram is linked")
    @property
    def has_telegram(self) -> bool:
        return self.telegram_id is not None

    @computed_field(description="Whether Google is linked")
    @property
    def has_google(self) -> bool:
        return self.google_sub is not None


class AdminUserCreateSchema(BaseModel):
    telegram_id: int = Field(
        gt=0,
        le=10_000_000_000,
        description="Telegram user ID",
        examples=[123456789],
    )
    first_name: str = Field(
        min_length=1,
        max_length=255,
        description="First name",
        examples=["Pavlo"],
    )
    last_name: str | None = Field(
        default=None,
        max_length=255,
        description="Last name",
        examples=["Ivanov"],
    )
    username: str | None = Field(
        default=None,
        min_length=1,
        max_length=255,
        pattern=r"^[A-Za-z0-9_]+$",
        description="Telegram username without @",
        examples=["incidentflow_user"],
    )
    language_code: str | None = Field(
        default=None,
        max_length=10,
        pattern=r"^[a-z]{2}(-[A-Z]{2})?$",
        description="Language code",
        examples=["ru"],
    )
    photo_url: str | None = Field(
        default=None,
        max_length=512,
        pattern=r"^https://.*$",
        description="Avatar URL https",
        examples=["https://t.me/i/userpic/320/test.jpg"],
    )
    is_blocked: bool = Field(default=False, description="Is blocked")


class UserUpdateSchema(BaseModel):
    username: str | None = Field(
        default=None,
        min_length=1,
        max_length=255,
        pattern=r"^[A-Za-z0-9_]+$",
        description="Telegram username",
        examples=["new_user"],
    )
    first_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=255,
        description="First name",
        examples=["Pavlo"],
    )
    last_name: str | None = Field(
        default=None, max_length=255, description="Last name", examples=["Ivanov"]
    )
    language_code: str | None = Field(
        default=None,
        max_length=10,
        pattern=r"^[a-z]{2}(-[A-Z]{2})?$",
        description="Language code",
        examples=["uk"],
    )
    photo_url: str | None = Field(
        default=None,
        max_length=512,
        pattern=r"^https://.*$",
        description="Avatar URL https",
        examples=["https://t.me/i/userpic/320/test.jpg"],
    )
    is_blocked: bool | None = Field(default=None, description="Is blocked")
