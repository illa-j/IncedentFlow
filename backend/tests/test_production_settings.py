import pytest
from pydantic import ValidationError

from adapters.settings.database import DatabaseSettings
from adapters.settings.security import SecuritySettings
from adapters.settings.settings import Settings
from adapters.settings.tokens import JwtTokenSettings
from adapters.settings.web import WebSettings


def production_settings(**overrides) -> Settings:
    values = {
        "APP_ENV": "production",
        "WEB_WORKERS": 2,
        "ADMIN_USERNAME": "admin",
        "ADMIN_PASSWORD": "StrongProductionPass123",
        "DATABASE_SETTINGS": DatabaseSettings(
            _env_file=None,
            DATABASE_URL=(
                "postgresql+asyncpg://incidentflow:secret@db:5432/incidentflow"
            ),
        ),
        "WEB_SETTINGS": WebSettings(
            _env_file=None,
            COOKIE_SECURE=True,
            CSRF_ENABLED=True,
            CORS_ALLOWED_ORIGINS="https://incidentflow.example",
        ),
        "SECURITY_SETTINGS": SecuritySettings(
            _env_file=None,
            SECURITY_ENABLED=True,
            SECURITY_PASSIVE_MODE=False,
            SECURITY_ENFORCE_HTTPS=True,
            SECURITY_PENETRATION_DETECTION=True,
            SECURITY_REDIS_URL="redis://redis:6379/0",
            SECURITY_REDIS_FAIL_OPEN=False,
        ),
        "JWT_TOKEN_SETTINGS": JwtTokenSettings(
            _env_file=None,
            SECRET_KEY_ACCESS="a" * 48,
            SECRET_KEY_REFRESH="b" * 48,
        ),
    }
    values.update(overrides)
    return Settings(_env_file=None, **values)


def test_production_settings_accept_a_secure_configuration():
    settings = production_settings()

    assert settings.APP_ENV == "production"
    assert settings.WEB_WORKERS == 2


def test_database_settings_only_accept_postgresql():
    with pytest.raises(ValidationError, match="PostgreSQL"):
        DatabaseSettings(
            _env_file=None, DATABASE_URL="sqlite+aiosqlite:///./db.sqlite"
        )


@pytest.mark.parametrize(
    "raw",
    [
        "postgresql://postgres:secret@postgres.railway.internal:5432/railway",
        "postgres://postgres:secret@postgres.railway.internal:5432/railway",
        "postgresql+asyncpg://postgres:secret@postgres.railway.internal:5432/railway",
    ],
)
def test_database_settings_normalize_railway_postgres_urls(raw):
    settings = DatabaseSettings(_env_file=None, DATABASE_URL=raw)

    assert settings.DATABASE_URL.startswith(
        "postgresql+asyncpg://postgres:secret@postgres.railway.internal:5432/railway"
    )


@pytest.mark.parametrize(
    ("override", "expected"),
    [
        (
            {
                "WEB_SETTINGS": WebSettings(
                    _env_file=None, COOKIE_SECURE=False
                )
            },
            "COOKIE_SECURE",
        ),
        (
            {
                "DATABASE_SETTINGS": DatabaseSettings(
                    _env_file=None,
                    DATABASE_URL=(
                        "postgresql+asyncpg://incidentflow:incidentflow@db:5432/incidentflow"
                    ),
                )
            },
            "default or placeholder password",
        ),
        (
            {
                "SECURITY_SETTINGS": SecuritySettings(
                    _env_file=None, SECURITY_REDIS_URL=""
                )
            },
            "SECURITY_REDIS_URL",
        ),
        (
            {"ADMIN_PASSWORD": "ChangeMe123!"},
            "ADMIN_PASSWORD",
        ),
    ],
)
def test_production_settings_reject_unsafe_values(override, expected):
    with pytest.raises(ValidationError, match=expected):
        production_settings(**override)
