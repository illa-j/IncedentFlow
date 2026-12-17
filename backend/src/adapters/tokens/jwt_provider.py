from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt

from adapters.settings import settings
from domain.exceptions import InvalidTokenError, TokenExpiredError
from ports.tokens import JwtProviderInterface


class JwtProvider(JwtProviderInterface):
    def _create_token(
        self,
        data: dict,
        secret_key: str,
        expires_delta: timedelta,
        token_type: str,
    ) -> str:
        to_encode = data.copy()
        now = datetime.now(UTC)
        to_encode.update(
            {
                "iat": now,
                "exp": now + expires_delta,
                "type": token_type,
                "jti": uuid4().hex,
            }
        )
        return jwt.encode(
            to_encode,
            secret_key,
            algorithm=settings.JWT_TOKEN_SETTINGS.JWT_ALGORITHM,
        )

    def create_access_token(
        self, data: dict, expires_delta: timedelta | None = None
    ) -> str:
        return self._create_token(
            data,
            settings.JWT_TOKEN_SETTINGS.SECRET_KEY_ACCESS,
            expires_delta
            or timedelta(
                minutes=settings.JWT_TOKEN_SETTINGS.ACCESS_KEY_TIMEDELTA_MINUTES
            ),
            token_type="access",
        )

    def create_refresh_token(
        self, data: dict, expires_delta: timedelta | None = None
    ) -> str:
        return self._create_token(
            data,
            settings.JWT_TOKEN_SETTINGS.SECRET_KEY_REFRESH,
            expires_delta
            or timedelta(
                minutes=settings.JWT_TOKEN_SETTINGS.REFRESH_KEY_TIMEDELTA_MINUTES
            ),
            token_type="refresh",
        )

    def decode_access_token(self, token: str) -> dict:
        try:
            payload = jwt.decode(
                token,
                settings.JWT_TOKEN_SETTINGS.SECRET_KEY_ACCESS,
                algorithms=[settings.JWT_TOKEN_SETTINGS.JWT_ALGORITHM],
                options={"require": ["exp", "iat", "sub", "type", "jti"]},
            )
            if payload.get("type") != "access":
                raise InvalidTokenError
            return payload
        except jwt.ExpiredSignatureError as e:
            raise TokenExpiredError from e
        except jwt.InvalidTokenError as e:
            raise InvalidTokenError from e

    def decode_refresh_token(self, token: str) -> dict:
        try:
            payload = jwt.decode(
                token,
                settings.JWT_TOKEN_SETTINGS.SECRET_KEY_REFRESH,
                algorithms=[settings.JWT_TOKEN_SETTINGS.JWT_ALGORITHM],
                options={"require": ["exp", "iat", "sub", "type", "jti"]},
            )
            if payload.get("type") != "refresh":
                raise InvalidTokenError
            return payload
        except jwt.ExpiredSignatureError as e:
            raise TokenExpiredError from e
        except jwt.InvalidTokenError as e:
            raise InvalidTokenError from e
