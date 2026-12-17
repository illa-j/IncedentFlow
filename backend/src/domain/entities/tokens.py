from dataclasses import dataclass
from datetime import datetime
from uuid import UUID


@dataclass
class TokenResponse:
    access_token: str
    refresh_token: str


@dataclass
class UserRefreshToken:
    id: int
    user_id: UUID
    expires_at: datetime


@dataclass
class AdminRefreshToken:
    id: int
    admin_id: UUID
    expires_at: datetime
