from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError

from adapters.api.errors.domain import (
    admin_not_found_error_handler,
    conflict_error_handler,
    database_error_handler,
    domain_validation_error_handler,
    invalid_credentials_error_handler,
    invalid_password_error_handler,
    invalid_refresh_token_error_handler,
    invalid_token_error_handler,
    key_error_handler,
    lookup_error_handler,
    os_error_handler,
    permission_denied_error_handler,
    plan_limit_exceeded_error_handler,
    telegram_auth_error_handler,
    token_expired_error_handler,
    user_blocked_error_handler,
    value_error_handler,
)
from adapters.api.errors.validation import request_validation_error_handler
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


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(
        RequestValidationError, request_validation_error_handler
    )
    app.add_exception_handler(UserBlockedError, user_blocked_error_handler)
    app.add_exception_handler(PermissionDeniedError, permission_denied_error_handler)
    app.add_exception_handler(
        InvalidCredentialsError, invalid_credentials_error_handler
    )
    app.add_exception_handler(InvalidPasswordError, invalid_password_error_handler)
    app.add_exception_handler(
        InvalidRefreshTokenError, invalid_refresh_token_error_handler
    )
    app.add_exception_handler(InvalidTokenError, invalid_token_error_handler)
    app.add_exception_handler(TokenExpiredError, token_expired_error_handler)
    app.add_exception_handler(DatabaseError, database_error_handler)
    app.add_exception_handler(ConflictError, conflict_error_handler)
    app.add_exception_handler(
        DomainValidationError, domain_validation_error_handler
    )
    app.add_exception_handler(
        PlanLimitExceededError, plan_limit_exceeded_error_handler
    )
    app.add_exception_handler(AdminNotFoundError, admin_not_found_error_handler)
    app.add_exception_handler(LookupError, lookup_error_handler)
    app.add_exception_handler(KeyError, key_error_handler)
    app.add_exception_handler(OSError, os_error_handler)
    app.add_exception_handler(ValueError, value_error_handler)
    app.add_exception_handler(TelegramAuthError, telegram_auth_error_handler)
