from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from adapters.api.dependencies import (
    GoogleVerifierDep,
    UserServiceDep,
    VerifiedUser,
)
from adapters.api.schemas import (
    GoogleLoginSchema,
    MiniAppLoginSchema,
    MiniAppTokenPairSchema,
    RefreshRequestSchema,
    TelegramLoginSchema,
    TelegramSignInSchema,
    UserSchema,
)
from adapters.api.security.cookies import delete_cookie, set_cookie
from adapters.api.security.csrf import (
    clear_csrf_cookie_variants,
    renew_csrf_cookie,
)
from adapters.database.session import get_async_db
from adapters.settings import settings
from domain.exceptions import (
    InvalidRefreshTokenError,
    InvalidTokenError,
    TokenExpiredError,
    UserNotFoundError,
)

router = APIRouter(prefix="/users", tags=["users"])


def _issue_session_cookies(
    response: Response, request: Request, access_token: str, refresh_token: str
) -> None:
    set_cookie(
        response,
        settings.WEB_SETTINGS.CLIENT_ACCESS_TOKEN_COOKIE,
        access_token,
        settings.JWT_TOKEN_SETTINGS.ACCESS_KEY_TIMEDELTA_MINUTES * 60,
        request=request,
    )
    set_cookie(
        response,
        settings.WEB_SETTINGS.CLIENT_REFRESH_TOKEN_COOKIE,
        refresh_token,
        settings.JWT_TOKEN_SETTINGS.REFRESH_KEY_TIMEDELTA_MINUTES * 60,
        request=request,
    )
    set_cookie(
        response,
        settings.WEB_SETTINGS.CLIENT_AUTH_HINT_COOKIE,
        "1",
        settings.JWT_TOKEN_SETTINGS.REFRESH_KEY_TIMEDELTA_MINUTES * 60,
        request=request,
        httponly=False,
    )


def _clear_session_cookies(
    response: Response, request: Request
) -> None:
    delete_cookie(
        response, settings.WEB_SETTINGS.CLIENT_ACCESS_TOKEN_COOKIE, request=request
    )
    delete_cookie(
        response, settings.WEB_SETTINGS.CLIENT_REFRESH_TOKEN_COOKIE, request=request
    )
    delete_cookie(
        response, settings.WEB_SETTINGS.CLIENT_AUTH_HINT_COOKIE, request=request
    )
    clear_csrf_cookie_variants(response, request)


@router.post(
    "/login/",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def login_via_telegram(
    data: TelegramSignInSchema,
    service: UserServiceDep,
    response: Response,
    request: Request,
) -> None:
    result = await service.login_via_telegram(
        data.model_dump(), settings.TELEGRAM_SETTINGS.bot_tokens
    )

    renew_csrf_cookie(response, request)
    _issue_session_cookies(
        response, request, result.access_token, result.refresh_token
    )


@router.post(
    "/login/miniapp/",
    response_model=MiniAppTokenPairSchema,
    status_code=status.HTTP_200_OK,
)
async def login_via_miniapp(
    data: MiniAppLoginSchema,
    service: UserServiceDep,
    response: Response,
    request: Request,
) -> MiniAppTokenPairSchema:
    """Sign in with Telegram MiniApp ``initData``; creates the account if needed.

    The response also carries the token pair: in Telegram Web/Desktop the app
    lives in an iframe on ``web.telegram.org``, where our cookies are
    third-party. Cookies are still issued for the mobile client.
    """
    result = await service.login_via_webapp(
        data.init_data, settings.TELEGRAM_SETTINGS.bot_tokens
    )

    renew_csrf_cookie(response, request)
    _issue_session_cookies(
        response, request, result.access_token, result.refresh_token
    )

    return MiniAppTokenPairSchema(
        access_token=result.access_token,
        refresh_token=result.refresh_token,
    )


@router.post(
    "/login/google/",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def login_via_google(
    data: GoogleLoginSchema,
    service: UserServiceDep,
    verifier: GoogleVerifierDep,
    response: Response,
    request: Request,
) -> None:
    """Sign in or auto-register with a Google ID token (GIS flow)."""
    if not verifier.configured:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Google login is not configured",
        )
    account = await verifier.verify(data.credential)
    result = await service.login_via_google(account)

    renew_csrf_cookie(response, request)
    _issue_session_cookies(
        response, request, result.access_token, result.refresh_token
    )


@router.post(
    "/refresh/",
    response_model=MiniAppTokenPairSchema | None,
)
async def refresh(
    service: UserServiceDep,
    response: Response,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_async_db)],
    body: RefreshRequestSchema | None = None,
    refresh_token: str | None = Cookie(
        default=None, alias=settings.WEB_SETTINGS.CLIENT_REFRESH_TOKEN_COOKIE
    ),
) -> MiniAppTokenPairSchema | None:
    """Rotate the session from the refresh cookie or request body."""
    body_token = body.refresh_token if body is not None else None
    token = body_token or refresh_token
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token not found",
        )
    try:
        result = await service.refresh(token)
    except (
        InvalidRefreshTokenError,
        InvalidTokenError,
        TokenExpiredError,
        UserNotFoundError,
    ):
        # Replay revocation must survive the error response: raising here would
        # make the request-scoped session roll back the deleted token rows.
        await db.commit()
        # JSONResponse is used instead of HTTPException because this 401 must
        # also carry Set-Cookie deletions; an exception handler builds a new
        # response and would silently drop them.
        error_response = JSONResponse(
            status_code=401, content={"detail": "Invalid or expired refresh token"}
        )
        _clear_session_cookies(error_response, request)
        return error_response

    _issue_session_cookies(
        response, request, result.access_token, result.refresh_token
    )
    renew_csrf_cookie(response, request)

    if body_token is None:
        response.status_code = status.HTTP_204_NO_CONTENT
        return None
    return MiniAppTokenPairSchema(
        access_token=result.access_token,
        refresh_token=result.refresh_token,
    )


@router.post(
    "/logout/",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def logout(
    service: UserServiceDep,
    response: Response,
    request: Request,
    body: RefreshRequestSchema | None = None,
    refresh_token: str | None = Cookie(
        default=None, alias=settings.WEB_SETTINGS.CLIENT_REFRESH_TOKEN_COOKIE
    ),
) -> None:
    """Revoke the session on the server, then clear the browser cookies."""
    token = (body.refresh_token if body else None) or refresh_token
    if token:
        await service.logout(token)
    _clear_session_cookies(response, request)


@router.post(
    "/me/google/",
    response_model=UserSchema,
    status_code=status.HTTP_200_OK,
)
async def link_google(
    data: GoogleLoginSchema,
    service: UserServiceDep,
    verifier: GoogleVerifierDep,
    user: VerifiedUser,
) -> UserSchema:
    """Link a Google account to the current user."""
    if not verifier.configured:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Google login is not configured",
        )
    account = await verifier.verify(data.credential)
    updated = await service.link_google(user.id, account)
    return UserSchema.model_validate(updated, from_attributes=True)


@router.delete(
    "/me/google/",
    response_model=UserSchema,
    status_code=status.HTTP_200_OK,
)
async def unlink_google(
    service: UserServiceDep,
    user: VerifiedUser,
) -> UserSchema:
    updated = await service.unlink_google(user.id)
    return UserSchema.model_validate(updated, from_attributes=True)


@router.post(
    "/me/telegram/",
    response_model=UserSchema,
    status_code=status.HTTP_200_OK,
)
async def link_telegram(
    data: TelegramLoginSchema,
    service: UserServiceDep,
    user: VerifiedUser,
) -> UserSchema:
    """Link a Telegram account to the current user."""
    updated = await service.link_telegram(
        user.id, data.model_dump(), settings.TELEGRAM_SETTINGS.bot_tokens
    )
    return UserSchema.model_validate(updated, from_attributes=True)


@router.delete(
    "/me/telegram/",
    response_model=UserSchema,
    status_code=status.HTTP_200_OK,
)
async def unlink_telegram(
    service: UserServiceDep,
    user: VerifiedUser,
) -> UserSchema:
    updated = await service.unlink_telegram(user.id)
    return UserSchema.model_validate(updated, from_attributes=True)


@router.get(
    "/me/",
    response_model=UserSchema,
    status_code=status.HTTP_200_OK,
)
async def get_me(user: VerifiedUser) -> UserSchema:
    return UserSchema.model_validate(user, from_attributes=True)


@router.delete(
    "/me/",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_me(
    service: UserServiceDep,
    user: VerifiedUser,
    response: Response,
    request: Request,
) -> None:
    await service.delete_account(user.id)
    _clear_session_cookies(response, request)
