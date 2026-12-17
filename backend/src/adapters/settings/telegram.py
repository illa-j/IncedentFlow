from pydantic import Field

from adapters.settings.base import BaseAppSettings


class TelegramSettings(BaseAppSettings):
    """Single Telegram bot used for login, alerts and interactive commands."""

    BOT_TOKEN: str = ""
    BOT_USERNAME: str = ""
    TELEGRAM_API_BASE_URL: str = "https://api.telegram.org"
    PUBLIC_APP_URL: str = "http://localhost:8081"
    TELEGRAM_LINK_TOKEN_TTL_MINUTES: int = Field(default=10, ge=1, le=1440)
    TELEGRAM_POLL_TIMEOUT_SECONDS: int = Field(default=25, ge=0, le=50)
    TELEGRAM_POLL_LOCK_TTL_SECONDS: int = Field(default=30, ge=5, le=300)
    TELEGRAM_POLL_HEARTBEAT_TTL_SECONDS: int = Field(default=60, ge=5, le=600)

    @property
    def bot_tokens(self) -> list[str]:
        token = self.BOT_TOKEN.strip()
        return [token] if token else []

    @property
    def bot_username(self) -> str:
        return self.BOT_USERNAME.strip().lstrip("@")

    @property
    def public_app_url(self) -> str:
        return (
            self.PUBLIC_APP_URL.strip() or "http://localhost:8081"
        ).rstrip("/")
