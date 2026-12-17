from __future__ import annotations

import contextlib
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from typing import Annotated
from uuid import UUID

from fastapi import Cookie, Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from adapters.api.dependencies.services import AdminServiceDep, UserServiceDep
from adapters.database.models import AdminRefreshTokenModel, UserRefreshTokenModel
from adapters.database.session import get_async_db
from adapters.google import GoogleIdTokenVerifier
from adapters.settings import settings
from adapters.tokens import JwtProvider
from domain.entities import Admin, User
from domain.exceptions import (
    AdminNotFoundError,
    InvalidTokenError,
    OwnerRequiredError,
    TokenExpiredError,
)
from domain.guards import require_verified_user

_last_active_at: dict[UUID, datetime] = {}
_LAST_ACTIVE_INTERVAL = timedelta(minutes=5)


def _is_uuid(value: object) -> bool:
    try:
        UUID(str(value))
    except (TypeError, ValueError):
        return False
    return True


async def _require_active_session(
    db: AsyncSession,
    model: type[AdminRefreshTokenModel] | type[UserRefreshTokenModel],
    principal_id: object,
    payload: dict,
) -> None:
    """A signed access token is valid only while its DB session row exists."""
    session_hash = payload.get("session")
    if not isinstance(session_hash, str) or len(session_hash) != 64:
        raise HTTPException(status_code=401, detail="Session has been revoked")

    try:
        uid = UUID(str(principal_id))
    except (TypeError, ValueError) as e:
        raise HTTPException(status_code=401, detail="Invalid token") from e

    principal_column = (
        model.admin_id if model is AdminRefreshTokenModel else model.user_id
    )
    active = await db.scalar(
        select(model.id).where(
            model._hashed_token == session_hash,
            principal_column == uid,
            model.expires_at > datetime.now(UTC),
        )
    )
    if active is None:
        raise HTTPException(status_code=401, detail="Session has been revoked")


async def get_current_admin(
    service: AdminServiceDep,
    db: Annotated[AsyncSession, Depends(get_async_db)],
    access_token: str | None = Cookie(
        default=None, alias=settings.WEB_SETTINGS.ADMIN_ACCESS_TOKEN_COOKIE
    ),
) -> dict:
    if not access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    try:
        payload = JwtProvider().decode_access_token(access_token)
    except TokenExpiredError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
        ) from e
    except InvalidTokenError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        ) from e

    admin_id = payload.get("admin_id")
    if not _is_uuid(admin_id) or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token"
        )

    await _require_active_session(db, AdminRefreshTokenModel, admin_id, payload)
    try:
        await service.get_admin(str(admin_id))
    except AdminNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token"
        ) from e
    return payload


async def require_owner(current_admin: dict, service) -> Admin:
    admin_id = current_admin.get("admin_id")
    if not admin_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated"
        )
    admin = await service.get_admin(str(admin_id))
    if not admin.is_owner:
        raise OwnerRequiredError
    return admin


async def get_current_owner(
    current_admin: CurrentAdmin,
    service: AdminServiceDep,
) -> Admin:
    return await require_owner(current_admin, service)


def _bearer_token(authorization: str | None) -> str | None:
    if not authorization:
        return None
    scheme, _, value = authorization.partition(" ")
    if scheme.lower() != "bearer":
        return None
    token = value.strip()
    return token or None


async def get_current_user(
    db: Annotated[AsyncSession, Depends(get_async_db)],
    access_token: str | None = Cookie(
        default=None, alias=settings.WEB_SETTINGS.CLIENT_ACCESS_TOKEN_COOKIE
    ),
    authorization: Annotated[str | None, Header()] = None,
) -> dict:
    """User session from a cookie or a MiniApp Bearer token.

    The Authorization header takes priority when present. CSRF is not weakened:
    browsers do not attach it automatically.
    """
    token = _bearer_token(authorization) or access_token
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    try:
        payload = JwtProvider().decode_access_token(token)
    except TokenExpiredError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
        ) from e
    except InvalidTokenError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        ) from e

    if "admin_id" in payload or not _is_uuid(payload.get("sub")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token"
        )
    await _require_active_session(db, UserRefreshTokenModel, payload["sub"], payload)
    return payload


async def get_verified_user(
    current_user: CurrentUser,
    service: UserServiceDep,
) -> User:
    user = await service.get_user(UUID(current_user["sub"]))
    require_verified_user(user)

    now = datetime.now(UTC)
    previous = _last_active_at.get(user.id)
    if previous is None or now - previous >= _LAST_ACTIVE_INTERVAL:
        _last_active_at[user.id] = now
        with contextlib.suppress(Exception):
            await service.update_last_active_by_id(user.id, now)
    return user


@lru_cache(maxsize=1)
def _google_verifier_instance() -> GoogleIdTokenVerifier:
    return GoogleIdTokenVerifier()


def get_google_verifier() -> GoogleIdTokenVerifier:
    return _google_verifier_instance()


CurrentAdmin = Annotated[dict, Depends(get_current_admin)]
CurrentOwner = Annotated[Admin, Depends(get_current_owner)]
CurrentUser = Annotated[dict, Depends(get_current_user)]
VerifiedUser = Annotated[User, Depends(get_verified_user)]
GoogleVerifierDep = Annotated[GoogleIdTokenVerifier, Depends(get_google_verifier)]
