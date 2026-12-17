from pydantic import Field, field_validator

from adapters.settings.base import BaseAppSettings

POSTGRES_ASYNC_SCHEME = "postgresql+asyncpg://"


class DatabaseSettings(BaseAppSettings):
    """PostgreSQL connection settings (asyncpg driver)."""

    DATABASE_URL: str = (
        "postgresql+asyncpg://incidentflow:incidentflow@localhost:5432/incidentflow"
    )
    DB_POOL_SIZE: int = Field(default=5, ge=1)
    DB_MAX_OVERFLOW: int = Field(default=10, ge=0)

    @field_validator("DATABASE_URL")
    @classmethod
    def _require_postgresql(cls, value: str) -> str:
        url = value.strip()
        # Railway's managed PostgreSQL exposes postgresql:// (and some hosts
        # use postgres://). Normalize those to the asyncpg driver expected by
        # SQLAlchemy while still rejecting non-PostgreSQL databases.
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                url = POSTGRES_ASYNC_SCHEME + url[len(prefix) :]
                break
        if not url.startswith(POSTGRES_ASYNC_SCHEME):
            raise ValueError(
                "DATABASE_URL must be a PostgreSQL URL using the asyncpg driver "
                f"({POSTGRES_ASYNC_SCHEME}...)"
            )
        return url
