from typing import Literal

from pydantic import Field, ValidationError, model_validator

from adapters.settings.base import BaseAppSettings
from adapters.settings.database import DatabaseSettings
from adapters.settings.google import GoogleSettings
from adapters.settings.security import SecuritySettings
from adapters.settings.telegram import TelegramSettings
from adapters.settings.tokens import JwtTokenSettings
from adapters.settings.web import LoginGuardSettings, WebSettings
from adapters.settings.worker import WorkerJobSettings
from domain.validators import AuthValidator

_WEAK_ADMIN_PASSWORDS = {
    "changeme",
    "changeme123!",
    "admin",
    "admin123",
    "password",
    "password123",
    "incidentflow",
}


class Settings(BaseAppSettings):
    APP_ENV: Literal["development", "staging", "production"] = "development"
    WEB_WORKERS: int = Field(default=1, ge=1, le=64)
    LOG_LEVEL: Literal[
        "critical", "error", "warning", "info", "debug", "trace"
    ] = "info"

    DATABASE_SETTINGS: DatabaseSettings = Field(default_factory=DatabaseSettings)
    WEB_SETTINGS: WebSettings = Field(default_factory=WebSettings)
    SECURITY_SETTINGS: SecuritySettings = Field(default_factory=SecuritySettings)
    LOGIN_GUARD_SETTINGS: LoginGuardSettings = Field(
        default_factory=LoginGuardSettings
    )
    JWT_TOKEN_SETTINGS: JwtTokenSettings = Field(default_factory=JwtTokenSettings)
    TELEGRAM_SETTINGS: TelegramSettings = Field(default_factory=TelegramSettings)
    GOOGLE_SETTINGS: GoogleSettings = Field(default_factory=GoogleSettings)
    WORKER_SETTINGS: WorkerJobSettings = Field(default_factory=WorkerJobSettings)

    # Bootstrap owner, created once on first startup.
    ADMIN_USERNAME: str = "admin"
    ADMIN_PASSWORD: str

    @model_validator(mode="after")
    def _validate_production_configuration(self) -> Settings:
        if self.APP_ENV != "production":
            return self

        problems: list[str] = []

        if not self.WEB_SETTINGS.COOKIE_SECURE:
            problems.append("COOKIE_SECURE must be true")
        if not self.WEB_SETTINGS.CSRF_ENABLED:
            problems.append("CSRF_ENABLED must be true")
        if not self.SECURITY_SETTINGS.SECURITY_ENABLED:
            problems.append("SECURITY_ENABLED must be true")
        if self.SECURITY_SETTINGS.SECURITY_PASSIVE_MODE:
            problems.append("SECURITY_PASSIVE_MODE must be false")
        if not self.SECURITY_SETTINGS.SECURITY_ENFORCE_HTTPS:
            problems.append("SECURITY_ENFORCE_HTTPS must be true")
        if not self.SECURITY_SETTINGS.SECURITY_PENETRATION_DETECTION:
            problems.append("SECURITY_PENETRATION_DETECTION must be true")

        redis_url = self.SECURITY_SETTINGS.SECURITY_REDIS_URL.strip()
        if not redis_url:
            problems.append(
                "SECURITY_REDIS_URL is required for shared rate-limit state"
            )
        if self.SECURITY_SETTINGS.SECURITY_REDIS_FAIL_OPEN:
            problems.append(
                "SECURITY_REDIS_FAIL_OPEN must be false in production"
            )

        database_url = self.DATABASE_SETTINGS.DATABASE_URL.lower()
        if (
            "incidentflow:incidentflow@" in database_url
            or "change-me" in database_url
            or "change_me" in database_url
            or "changeme" in database_url
        ):
            problems.append("DATABASE_URL uses a default or placeholder password")

        for origin in self.WEB_SETTINGS.cors_allowed_origins:
            if origin == "*" or not origin.startswith("https://"):
                problems.append(
                    f"CORS origin {origin!r} must be an exact https:// URL"
                )

        password = self.ADMIN_PASSWORD
        try:
            AuthValidator.validate_password_strength(password)
        except Exception:
            problems.append(
                "ADMIN_PASSWORD must be 8+ chars with upper, lower and digit"
            )
        if len(password) < 12:
            problems.append(
                "ADMIN_PASSWORD must be at least 12 characters in production"
            )
        if password.lower() in _WEAK_ADMIN_PASSWORDS:
            problems.append("ADMIN_PASSWORD uses a well-known default")

        for name, secret in (
            ("SECRET_KEY_ACCESS", self.JWT_TOKEN_SETTINGS.SECRET_KEY_ACCESS),
            ("SECRET_KEY_REFRESH", self.JWT_TOKEN_SETTINGS.SECRET_KEY_REFRESH),
        ):
            lowered = secret.lower()
            if (
                lowered.startswith("replace-with")
                or "change-me" in lowered
                or "example" in lowered
            ):
                problems.append(f"{name} still contains a placeholder")

        if problems:
            raise ValueError(
                "Production configuration is invalid:\n- "
                + "\n- ".join(problems)
            )
        return self


def _load_settings() -> Settings:
    """Build settings without echoing secret input values on failure."""
    try:
        return Settings()
    except ValidationError as exc:
        details: list[str] = []
        for error in exc.errors():
            location = ".".join(
                str(part) for part in error.get("loc", ())
            )
            message = str(error.get("msg", "invalid configuration"))
            details.append(
                f"{location}: {message}" if location else message
            )
        raise RuntimeError(
            "Invalid configuration:\n- " + "\n- ".join(details)
        ) from None


settings = _load_settings()
