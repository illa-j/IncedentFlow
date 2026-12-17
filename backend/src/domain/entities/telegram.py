from dataclasses import dataclass
from datetime import datetime
from uuid import UUID


@dataclass
class TelegramChat:
    id: UUID
    user_id: UUID
    chat_id: int
    telegram_user_id: int
    username: str | None
    first_name: str | None
    notifications_enabled: bool
    linked_at: datetime
    last_seen_at: datetime | None = None


@dataclass
class TelegramLinkToken:
    id: UUID
    user_id: UUID
    token_hash: str
    expires_at: datetime
    used_at: datetime | None
    created_at: datetime
