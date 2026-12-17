from dataclasses import dataclass
from datetime import datetime
from uuid import UUID


@dataclass
class TelegramUserData:
    telegram_id: int
    username: str | None
    first_name: str
    last_name: str | None
    language_code: str | None
    photo_url: str | None = None


@dataclass
class GoogleAccountData:
    """Verified data from a Google ID token (the signature is already checked)."""

    sub: str
    email: str | None = None
    email_verified: bool = False
    name: str | None = None
    given_name: str | None = None
    family_name: str | None = None
    picture: str | None = None


@dataclass
class User:
    """One account that can have Telegram and/or Google linked.

    At least one sign-in method is always present (also enforced by a CHECK
    constraint in the database).
    """

    id: UUID
    telegram_id: int | None
    username: str | None
    first_name: str
    last_name: str | None
    language_code: str | None
    photo_url: str | None
    registered_at: datetime | None
    last_active_at: datetime | None
    google_sub: str | None = None
    google_email: str | None = None
    is_blocked: bool = False
    telegram_alerts_disabled: bool = False

    @property
    def has_telegram(self) -> bool:
        return self.telegram_id is not None

    @property
    def has_google(self) -> bool:
        return self.google_sub is not None
