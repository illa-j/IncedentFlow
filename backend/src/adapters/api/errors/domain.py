from logging import getLogger

from fastapi import Request
from fastapi.responses import JSONResponse

from domain.exceptions import (
    AdminNotFoundError,
    ConflictError,
    DatabaseError,
    InvalidCredentialsError,
    InvalidPasswordError,
    InvalidRefreshTokenError,
    InvalidTokenError,
    PermissionDeniedError,
    PlanLimitExceededError,
    TelegramAuthError,
    TokenExpiredError,
    UserBlockedError,
)
from domain.exceptions import ValidationError as DomainValidationError

logger = getLogger(__name__)


def _detail_for(exc: Exception, fallback: str) -> str:
    """Only pass through messages this codebase wrote."""
    module = type(exc).__module__ or ""
    if module.startswith("domain."):
        return str(exc)
    return fallback


async def user_blocked_error_handler(
    request: Request, exc: UserBlockedError
) -> JSONResponse:
    return JSONResponse(status_code=403, content={"detail": str(exc)})


async def plan_limit_exceeded_error_handler(
    request: Request, exc: PlanLimitExceededError
) -> JSONResponse:
    return JSONResponse(
        status_code=403,
        content={
            "detail": str(exc),
            "code": "plan_limit_reached",
        },
    )


async def permission_denied_error_handler(
    request: Request, exc: PermissionDeniedError
) -> JSONResponse:
    logger.info(
        "Permission denied on %s %s: %s", request.method, request.url.path, exc
    )
    return JSONResponse(status_code=403, content={"detail": str(exc)})


async def invalid_credentials_error_handler(
    request: Request, exc: InvalidCredentialsError
) -> JSONResponse:
    return JSONResponse(status_code=401, content={"detail": str(exc)})


async def invalid_password_error_handler(
    request: Request, exc: InvalidPasswordError
) -> JSONResponse:
    return JSONResponse(status_code=400, content={"detail": str(exc)})


async def invalid_refresh_token_error_handler(
    request: Request, exc: InvalidRefreshTokenError
) -> JSONResponse:
    return JSONResponse(status_code=401, content={"detail": str(exc)})


async def invalid_token_error_handler(
    request: Request, exc: InvalidTokenError
) -> JSONResponse:
    return JSONResponse(status_code=401, content={"detail": str(exc)})


async def token_expired_error_handler(
    request: Request, exc: TokenExpiredError
) -> JSONResponse:
    return JSONResponse(status_code=401, content={"detail": str(exc)})


async def database_error_handler(
    request: Request, exc: DatabaseError
) -> JSONResponse:
    logger.exception(
        "Database failure on %s %s: %s",
        request.method,
        request.url.path,
        getattr(exc, "cause", None) or exc,
    )
    return JSONResponse(
        status_code=503,
        content={"detail": "Service temporarily unavailable"},
        headers={"Retry-After": "5"},
    )


async def admin_not_found_error_handler(
    request: Request, exc: AdminNotFoundError
) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": str(exc)})


async def lookup_error_handler(request: Request, exc: LookupError) -> JSONResponse:
    return JSONResponse(
        status_code=404,
        content={"detail": _detail_for(exc, "Not found")},
    )


async def key_error_handler(request: Request, exc: KeyError) -> JSONResponse:
    logger.exception("Unhandled KeyError on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


async def os_error_handler(request: Request, exc: OSError) -> JSONResponse:
    logger.exception("Unhandled OS error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


async def value_error_handler(request: Request, exc: ValueError) -> JSONResponse:
    logger.warning("Bad request on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(
        status_code=400,
        content={"detail": _detail_for(exc, "Invalid request")},
    )


async def telegram_auth_error_handler(
    request: Request, exc: TelegramAuthError
) -> JSONResponse:
    return JSONResponse(
        status_code=400,
        content={"detail": _detail_for(exc, "Invalid request")},
    )


async def conflict_error_handler(
    request: Request, exc: ConflictError
) -> JSONResponse:
    return JSONResponse(status_code=409, content={"detail": str(exc)})


async def domain_validation_error_handler(
    request: Request, exc: DomainValidationError
) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={
            "detail": exc.message,
            "errors": [{"field": exc.field, "message": exc.message}],
        },
    )
