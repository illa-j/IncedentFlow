from pydantic import BaseModel, Field


class MessageResponse(BaseModel):
    message: str = Field(
        min_length=2,
        max_length=10000,
        description="Human-readable response message",
        examples=["Operation completed successfully"],
    )


class CountResponse(BaseModel):
    total: int = Field(
        ge=0,
        description="Total number of items matching the query",
        examples=[42],
    )


class PublicConfigSchema(BaseModel):
    google_enabled: bool = Field(
        description="Whether Google ID-token login is configured"
    )
    google_client_id: str | None = Field(
        default=None,
        description="Public Google OAuth client ID (safe to expose)",
    )
    telegram_enabled: bool = Field(
        description="Whether Telegram Login Widget is configured"
    )
    telegram_bot_username: str | None = Field(
        default=None,
        description="Public Telegram bot username for the Login Widget",
    )
