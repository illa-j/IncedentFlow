from pydantic import Field

from adapters.settings.base import BaseAppSettings


class SecuritySettings(BaseAppSettings):
    """fastapi-guard configuration.

    Redis is optional: when ``SECURITY_REDIS_URL`` is empty, guard keeps its
    state in memory (per process). A multi-worker setup should point it at
    a shared Redis instance.
    """

    SECURITY_ENABLED: bool = True
    SECURITY_PASSIVE_MODE: bool = False

    SECURITY_RATE_LIMIT: int = Field(default=1200, ge=1)
    SECURITY_RATE_LIMIT_WINDOW: int = Field(default=60, ge=1)
    SECURITY_AUTO_BAN_THRESHOLD: int = Field(default=10, ge=1)
    SECURITY_AUTO_BAN_DURATION: int = Field(default=3600, ge=1)

    SECURITY_ENFORCE_HTTPS: bool = False
    SECURITY_BLOCKED_USER_AGENTS: str = ""
    SECURITY_TRUSTED_PROXIES: str = (
        "127.0.0.1/32,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16"
    )
    SECURITY_PENETRATION_DETECTION: bool = True
    SECURITY_EXCLUDED_DETECTION_HEADERS: str = (
        "x-forwarded-for,x-real-ip,referer"
    )
    SECURITY_EXCLUDED_SEMANTIC_DETECTION_HEADERS: str = "referer"
    SECURITY_EXCLUDE_PATHS: str = (
        "/docs,/redoc,/openapi.json,/health,/health/ready"
    )

    SECURITY_REDIS_URL: str = ""
    SECURITY_REDIS_PREFIX: str = "incidentflow:guard"
    SECURITY_REDIS_FAIL_OPEN: bool = True
