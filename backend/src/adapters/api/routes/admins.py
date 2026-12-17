from typing import Annotated

from fastapi import (
    APIRouter,
    Cookie,
    Depends,
    HTTPException,
    Query,
    Request,
    Response,
    status,
)
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from adapters.api.dependencies import (
    AdminAuditServiceDep,
    AdminServiceDep,
    BillingServiceDep,
    CurrentAdmin,
    require_owner,
)
from adapters.api.routes.admin_helpers import client_ip
from adapters.api.schemas import (
    AdminChangePasswordSchema,
    AdminCredentialsSchema,
    AdminSchema,
    BillingRefundSchema,
    MessageResponse,
)
from adapters.api.security.cookies import delete_cookie, set_cookie
from adapters.api.security.csrf import (
    clear_csrf_cookie_variants,
    renew_csrf_cookie,
)
from adapters.api.security.login_guard import (
    clear_failures,
    is_locked,
    record_failure,
)
from adapters.database.session import get_async_db
from adapters.settings import settings
from domain.entities import Admin
from domain.exceptions import (
    InvalidCredentialsError,
    InvalidRefreshTokenError,
    InvalidTokenError,
    TokenExpiredError,
)

router = APIRouter(prefix="/admin", tags=["admin"])


def _to_schema(admin: Admin) -> AdminSchema:
    if admin.id is None or admin.username is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Admin not found"
        )
    return AdminSchema(
        id=admin.id, username=admin.username, is_owner=admin.is_owner
    )


def _issue_admin_cookies(
    response: Response, request: Request, access_token: str, refresh_token: str
) -> None:
    set_cookie(
        response,
        settings.WEB_SETTINGS.ADMIN_ACCESS_TOKEN_COOKIE,
        access_token,
        settings.JWT_TOKEN_SETTINGS.ACCESS_KEY_TIMEDELTA_MINUTES * 60,
        request=request,
    )
    set_cookie(
        response,
        settings.WEB_SETTINGS.ADMIN_REFRESH_TOKEN_COOKIE,
        refresh_token,
        settings.JWT_TOKEN_SETTINGS.REFRESH_KEY_TIMEDELTA_MINUTES * 60,
        request=request,
    )


def _clear_admin_cookies(response: Response, request: Request) -> None:
    delete_cookie(
        response, settings.WEB_SETTINGS.ADMIN_ACCESS_TOKEN_COOKIE, request=request
    )
    delete_cookie(
        response, settings.WEB_SETTINGS.ADMIN_REFRESH_TOKEN_COOKIE, request=request
    )
    clear_csrf_cookie_variants(response, request)


@router.post(
    "/login/",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def login(
    credentials: AdminCredentialsSchema,
    service: AdminServiceDep,
    response: Response,
    request: Request,
) -> None:
    if await is_locked(credentials.username):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts, try again later",
        )
    try:
        result = await service.login(
            Admin(
                username=credentials.username,
                password=credentials.password,
            )
        )
    except InvalidCredentialsError:
        await record_failure(credentials.username)
        raise

    await clear_failures(credentials.username)
    _issue_admin_cookies(
        response, request, result.access_token, result.refresh_token
    )
    renew_csrf_cookie(response, request)


@router.post(
    "/refresh/",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def refresh(
    service: AdminServiceDep,
    response: Response,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_async_db)],
    refresh_token: str | None = Cookie(
        default=None, alias=settings.WEB_SETTINGS.ADMIN_REFRESH_TOKEN_COOKIE
    ),
) -> None:
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token not found",
        )
    try:
        result = await service.refresh(refresh_token)
    except (InvalidRefreshTokenError, InvalidTokenError, TokenExpiredError):
        # Replay revocation must survive the error response; raising would cause
        # the request-scoped session to roll back the deleted token rows.
        await db.commit()
        # JSONResponse is used instead of HTTPException because this 401 must
        # also carry Set-Cookie deletions; an exception handler builds a new
        # response and would silently drop them.
        error_response = JSONResponse(
            status_code=401, content={"detail": "Invalid or expired refresh token"}
        )
        _clear_admin_cookies(error_response, request)
        return error_response

    _issue_admin_cookies(
        response, request, result.access_token, result.refresh_token
    )
    renew_csrf_cookie(response, request)


@router.post(
    "/logout/",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def logout(
    service: AdminServiceDep,
    response: Response,
    current_admin: CurrentAdmin,
    request: Request,
    refresh_token: str | None = Cookie(
        default=None, alias=settings.WEB_SETTINGS.ADMIN_REFRESH_TOKEN_COOKIE
    ),
) -> None:
    username = current_admin.get("sub")
    if refresh_token and username:
        await service.logout(str(username), refresh_token)
    _clear_admin_cookies(response, request)


@router.patch(
    "/change-password/",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
)
async def change_password(
    data: AdminChangePasswordSchema,
    service: AdminServiceDep,
    audit: AdminAuditServiceDep,
    request: Request,
    current_admin: CurrentAdmin,
) -> MessageResponse:
    """Change a password from an authenticated session only."""
    actor = str(current_admin.get("sub") or "")
    target = data.username or actor
    await service.change_password(
        Admin(
            username=target,
            password=data.old_password,
            new_password=data.new_password,
        ),
        actor_username=actor,
    )
    await audit.record(
        actor=current_admin,
        action="admin.password_changed",
        target_type="admin",
        target_id=target,
        payload={"self": target == actor},
        ip_address=client_ip(request),
    )
    return MessageResponse(message="Password changed successfully")


@router.post(
    "/",
    response_model=AdminSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_admin(
    data: AdminCredentialsSchema,
    service: AdminServiceDep,
    audit: AdminAuditServiceDep,
    request: Request,
    current_admin: CurrentAdmin,
) -> AdminSchema:
    await require_owner(current_admin, service)
    result = await service.create(
        Admin(username=data.username, password=data.password)
    )
    await audit.record(
        actor=current_admin,
        action="admin.created",
        target_type="admin",
        target_id=str(result.id) if result.id else None,
        payload={"username": result.username},
        ip_address=client_ip(request),
    )
    return _to_schema(result)


@router.get(
    "/",
    response_model=list[AdminSchema],
    status_code=status.HTTP_200_OK,
)
async def list_admins(
    _: CurrentAdmin,
    service: AdminServiceDep,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
) -> list[AdminSchema]:
    admins = await service.list_admins(skip=skip, limit=limit)
    return [_to_schema(admin) for admin in admins]


@router.get(
    "/me",
    response_model=AdminSchema,
    status_code=status.HTTP_200_OK,
)
async def get_me(
    current_admin: CurrentAdmin,
    service: AdminServiceDep,
) -> AdminSchema:
    admin_id = current_admin.get("admin_id")
    if admin_id:
        return _to_schema(await service.get_admin(str(admin_id)))

    username = current_admin.get("sub")
    if not username:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated"
        )
    admin = await service.find_by_username(str(username))
    if admin is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Admin not found"
        )
    return _to_schema(admin)


@router.delete(
    "/{admin_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_admin(
    admin_id: str,
    service: AdminServiceDep,
    audit: AdminAuditServiceDep,
    request: Request,
    current_admin: CurrentAdmin,
) -> None:
    owner = await require_owner(current_admin, service)
    if str(owner.id) == admin_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own account",
        )
    target = await service.get_admin(admin_id)
    if target.is_owner:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Owner account cannot be deleted",
        )
    await service.delete_admin(admin_id)
    await audit.record(
        actor=current_admin,
        action="admin.deleted",
        target_type="admin",
        target_id=admin_id,
        payload={"username": target.username},
        ip_address=client_ip(request),
    )


@router.post(
    "/billing/refund",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
)
async def refund_billing_payment(
    data: BillingRefundSchema,
    service: BillingServiceDep,
    admin_service: AdminServiceDep,
    audit: AdminAuditServiceDep,
    request: Request,
    current_admin: CurrentAdmin,
) -> MessageResponse:
    await require_owner(current_admin, admin_service)
    payment = await service.refund_payment(data.payment_id)
    await audit.record(
        actor=current_admin,
        action="payment.refunded",
        target_type="payment",
        target_id=str(payment.id),
        payload={
            "reason": data.reason,
            "amount_stars": payment.amount_stars,
            "plan": payment.plan.value,
            "user_id": str(payment.user_id),
        },
        ip_address=client_ip(request),
    )
    return MessageResponse(
        message=f"Payment {payment.id} refunded and plan access updated."
    )
