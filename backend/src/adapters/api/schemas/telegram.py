from datetime import datetime

from pydantic import BaseModel, Field


class TelegramStatusSchema(BaseModel):
    linked: bool = Field(description="Whether a Telegram chat is linked")
    notifications_enabled: bool = Field(
        description="Whether incident alerts are enabled for the linked chat"
    )
    telegram_username: str | None = Field(
        default=None,
        description="Telegram username of the linked chat owner",
    )
    linked_at: datetime | None = Field(
        default=None,
        description="When the Telegram chat was linked",
    )
    bot_username: str | None = Field(
        default=None,
        description="Public bot username used for deep links",
    )


class TelegramLinkTokenSchema(BaseModel):
    deep_link: str = Field(
        description="Telegram deep link that connects the user's chat"
    )
    expires_at: datetime = Field(
        description="When the one-time link token expires"
    )


class TelegramNotificationsUpdateSchema(BaseModel):
    enabled: bool = Field(
        description="Enable or pause Telegram incident alerts"
    )
