from pydantic import Field

from adapters.settings.base import BaseAppSettings


class WebSettings(BaseAppSettings):
    COOKIE_DOMAIN: str | None = None
    COOKIE_SAMESITE: str = "lax"
    COOKIE_SECURE: bool = False

    ADMIN_ACCESS_TOKEN_COOKIE: str = "ad_access_token"
    ADMIN_REFRESH_TOKEN_COOKIE: str = "ad_refresh_token"
    CLIENT_ACCESS_TOKEN_COOKIE: str = "cl_access_token"
    CLIENT_REFRESH_TOKEN_COOKIE: str = "cl_refresh_token"
    # Readable, non-sensitive hint so the public UI can avoid probing /users/me
    # for every anonymous visitor. It never authenticates anything by itself.
    CLIENT_AUTH_HINT_COOKIE: str = "cl_auth_hint"

    # Empty means same-origin only.
    CORS_ALLOWED_ORIGINS: str = ""

    CSRF_ENABLED: bool = True
    CSRF_COOKIE_NAME: str = "csrf_token"
    CSRF_HEADER_NAME: str = "X-CSRF-Token"
    CSRF_EXEMPT_PATHS: str = "/docs,/redoc,/openapi.json,/users/login/miniapp/"

    REFRESH_TOKEN_CLEANUP_ENABLED: bool = True
    REFRESH_TOKEN_CLEANUP_INTERVAL_MINUTES: int = Field(
        default=360, ge=5, le=10080
    )

    @property
    def cors_allowed_origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.CORS_ALLOWED_ORIGINS.split(",")
            if origin.strip()
        ]


class LoginGuardSettings(BaseAppSettings):
    LOGIN_MAX_FAILURES: int = Field(default=5, ge=1)
    LOGIN_WINDOW_SECONDS: int = Field(default=15 * 60, ge=1)
