from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from adapters.api.dependencies import (
    AdminAuditServiceDep,
    AdminServiceDep,
    AdminUserServiceDep,
    BillingServiceDep,
    CurrentAdmin,
    require_owner,
)
from adapters.api.routes.admin_helpers import client_ip
from adapters.api.schemas import (
    AdminPaymentListSchema,
    AdminPaymentSchema,
    AdminUserCreateSchema,
    AdminUserSchema,
    CountResponse,
    UserUpdateSchema,
)
from adapters.database.models import UserModel
from adapters.database.session import get_async_db

router = APIRouter(prefix="/admin/users", tags=["admin-users"])

SORTABLE_FIELDS = {
    "created_at",
    "last_active_at",
    "first_name",
    "username",
}

OWNER_ONLY_FIELDS = frozenset({"is_blocked"})


@router.get(
    "/",
    response_model=list[AdminUserSchema],
    status_code=status.HTTP_200_OK,
)
async def list_users(
    _: CurrentAdmin,
    service: AdminUserServiceDep,
    skip: int = Query(0, ge=0, description="Skip"),
    limit: int = Query(100, ge=1, le=100, description="Limit"),
    search: str | None = Query(
        None, max_length=100, description="Search by username, name, telegram_id"
    ),
    language_code: str | None = Query(
        None, max_length=10, description="Filter by language code"
    ),
    is_blocked: bool | None = Query(None, description="Filter by blocked status"),
    sort_by: str | None = Query(
        None,
        description="Sort field: created_at, last_active_at, first_name, username",
    ),
    sort_order: str = Query("desc", description="Sort order: asc or desc"),
) -> list[AdminUserSchema]:
    if sort_by and sort_by not in SORTABLE_FIELDS:
        sort_by = None
    if sort_order not in ("asc", "desc"):
        sort_order = "desc"
    views = await service.list_user_views(
        skip=skip,
        limit=limit,
        search=search,
        language_code=language_code,
        is_blocked=is_blocked,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return [AdminUserSchema.from_view(view) for view in views]


@router.get(
    "/count",
    response_model=CountResponse,
    status_code=status.HTTP_200_OK,
)
async def count_users(
    _: CurrentAdmin,
    service: AdminUserServiceDep,
    search: str | None = Query(
        None, max_length=100, description="Search by username, name, telegram_id"
    ),
    language_code: str | None = Query(
        None, max_length=10, description="Filter by language code"
    ),
    is_blocked: bool | None = Query(None, description="Filter by blocked status"),
) -> CountResponse:
    total = await service.count_users(
        search=search, language_code=language_code, is_blocked=is_blocked
    )
    return CountResponse(total=total)


@router.post(
    "/",
    response_model=AdminUserSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_user(
    data: AdminUserCreateSchema,
    current_admin: CurrentAdmin,
    service: AdminUserServiceDep,
    audit: AdminAuditServiceDep,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_async_db)],
) -> AdminUserSchema:
    user = UserModel(
        telegram_id=data.telegram_id,
        first_name=data.first_name,
        last_name=data.last_name,
        username=data.username,
        language_code=data.language_code,
        photo_url=data.photo_url,
        is_blocked=data.is_blocked,
    )
    db.add(user)
    try:
        await db.flush()
        await db.refresh(user)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A user with this Telegram ID already exists",
        ) from exc
    await audit.record(
        actor=current_admin,
        action="user.created",
        target_type="user",
        target_id=str(user.id),
        payload={
            "telegram_id": data.telegram_id,
            "username": data.username,
            "is_blocked": data.is_blocked,
        },
        ip_address=client_ip(request),
    )
    view = await service.get_user_view(user.id)
    return AdminUserSchema.from_view(view)


@router.get(
    "/{user_id}",
    response_model=AdminUserSchema,
    status_code=status.HTTP_200_OK,
)
async def get_user(
    user_id: UUID,
    _: CurrentAdmin,
    service: AdminUserServiceDep,
) -> AdminUserSchema:
    view = await service.get_user_view(user_id)
    return AdminUserSchema.from_view(view)


@router.get(
    "/{user_id}/payments",
    response_model=AdminPaymentListSchema,
    status_code=status.HTTP_200_OK,
)
async def list_user_payments(
    user_id: UUID,
    _: CurrentAdmin,
    service: AdminUserServiceDep,
    billing: BillingServiceDep,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
) -> AdminPaymentListSchema:
    await service.get_user(user_id)
    views, total = await billing.list_payments(
        skip=skip, limit=limit, user_id=user_id
    )
    return AdminPaymentListSchema(
        items=[AdminPaymentSchema.from_view(view) for view in views],
        total=total,
    )


@router.patch(
    "/{user_id}",
    response_model=AdminUserSchema,
    status_code=status.HTTP_200_OK,
)
async def update_user(
    user_id: UUID,
    data: UserUpdateSchema,
    current_admin: CurrentAdmin,
    admin_service: AdminServiceDep,
    service: AdminUserServiceDep,
    audit: AdminAuditServiceDep,
    request: Request,
) -> AdminUserSchema:
    fields = data.model_dump(exclude_unset=True)
    for field in ("first_name", "is_blocked"):
        if field in fields and fields[field] is None:
            fields.pop(field)
    if OWNER_ONLY_FIELDS & fields.keys():
        await require_owner(current_admin, admin_service)
    actor = str(current_admin.get("sub") or "")
    updated = await service.update_user(user_id, fields, actor=actor)
    if "is_blocked" in fields:
        action = "user.blocked" if bool(fields["is_blocked"]) else "user.unblocked"
    else:
        action = "user.updated"
    await audit.record(
        actor=current_admin,
        action=action,
        target_type="user",
        target_id=str(user_id),
        payload={"fields": sorted(fields.keys())},
        ip_address=client_ip(request),
    )
    view = await service.get_user_view(updated.id)
    return AdminUserSchema.from_view(view)


@router.delete(
    "/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_user(
    user_id: UUID,
    current_admin: CurrentAdmin,
    admin_service: AdminServiceDep,
    service: AdminUserServiceDep,
    audit: AdminAuditServiceDep,
    request: Request,
) -> None:
    await require_owner(current_admin, admin_service)
    view = await service.get_user_view(user_id)
    await service.delete_user(user_id)
    await audit.record(
        actor=current_admin,
        action="user.deleted",
        target_type="user",
        target_id=str(user_id),
        payload={
            "username": view.user.username,
            "telegram_id": view.user.telegram_id,
        },
        ip_address=client_ip(request),
    )
