"""fastapi-guard configuration for the HTTP adapter.

Rate limiting, IP banning, penetration detection, HTTPS enforcement and
optional Redis-backed shared state are configured from ``SecuritySettings``.
CORS is deliberately left to Starlette's ``CORSMiddleware`` in ``main.py`` so
there is only one source of CORS headers.
"""

import logging

from guard import SecurityConfig, SecurityDecorator

from adapters.settings import settings


class _GuardRequestLogFilter(logging.Filter):
    """Keep guard events, but never dump cookies or authorization headers."""

    def filter(self, record: logging.LogRecord) -> bool:
        message = record.getMessage()
        if "Headers: " in message:
            record.msg = message.partition("Headers: ")[0] + "Headers: [redacted]"
            record.args = ()
        return True


def _csv(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


def configure_guard_logging() -> None:
    """Attach the redaction filter to guard loggers and their handlers.

    Child loggers (``guard_core.handlers.*``) propagate to root handlers, so the
    filter also has to be present there to catch their records.
    """
    guard_filter = _GuardRequestLogFilter()
    targets = [
        logging.getLogger(),
        logging.getLogger("guard"),
        logging.getLogger("guard_core"),
    ]
    for logger in targets:
        if not any(isinstance(f, _GuardRequestLogFilter) for f in logger.filters):
            logger.addFilter(guard_filter)
        for handler in logger.handlers:
            if not any(
                isinstance(f, _GuardRequestLogFilter) for f in handler.filters
            ):
                handler.addFilter(guard_filter)


def build_security_config() -> SecurityConfig:
    security = settings.SECURITY_SETTINGS
    redis_url = security.SECURITY_REDIS_URL.strip()

    return SecurityConfig(
        passive_mode=security.SECURITY_PASSIVE_MODE,
        enable_rate_limiting=True,
        rate_limit=security.SECURITY_RATE_LIMIT,
        rate_limit_window=security.SECURITY_RATE_LIMIT_WINDOW,
        enable_ip_banning=True,
        auto_ban_threshold=security.SECURITY_AUTO_BAN_THRESHOLD,
        auto_ban_duration=security.SECURITY_AUTO_BAN_DURATION,
        enable_penetration_detection=security.SECURITY_PENETRATION_DETECTION,
        enforce_https=security.SECURITY_ENFORCE_HTTPS,
        blocked_user_agents=_csv(security.SECURITY_BLOCKED_USER_AGENTS),
        trusted_proxies=tuple(_csv(security.SECURITY_TRUSTED_PROXIES)),
        # TLS terminates at nginx/Railway's edge; trust X-Forwarded-Proto from
        # the configured proxy ranges so production HTTPS enforcement works.
        trust_x_forwarded_proto=True,
        excluded_detection_headers=set(
            _csv(security.SECURITY_EXCLUDED_DETECTION_HEADERS)
        ),
        excluded_semantic_detection_headers=set(
            _csv(security.SECURITY_EXCLUDED_SEMANTIC_DETECTION_HEADERS)
        ),
        exclude_paths=_csv(security.SECURITY_EXCLUDE_PATHS),
        enable_redis=bool(redis_url),
        redis_url=redis_url or None,
        redis_prefix=security.SECURITY_REDIS_PREFIX,
        redis_fail_open=security.SECURITY_REDIS_FAIL_OPEN,
        # Starlette CORSMiddleware owns CORS in this application.
        enable_cors=False,
    )


configure_guard_logging()
security_decorator = SecurityDecorator(build_security_config())
