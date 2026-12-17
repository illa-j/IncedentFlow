from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from adapters.api.dependencies import (
    AdminAuditServiceDep,
    AdminDashboardServiceDep,
    CurrentAdmin,
)
from adapters.api.schemas import (
    AdminAuditListSchema,
    AdminAuditLogSchema,
    AdminOverviewSchema,
    AdminSystemSchema,
)
from adapters.api.security.shared_state import get_redis
from adapters.database.session import get_async_db

router = APIRouter(prefix="/admin", tags=["admin-dashboard"])


@router.get(
    "/overview",
    response_model=AdminOverviewSchema,
    status_code=status.HTTP_200_OK,
)
async def get_admin_overview(
    _: CurrentAdmin,
    service: AdminDashboardServiceDep,
) -> AdminOverviewSchema:
    overview = await service.get_overview()
    return AdminOverviewSchema.from_entity(overview)


@router.get(
    "/system",
    response_model=AdminSystemSchema,
    status_code=status.HTTP_200_OK,
)
async def get_admin_system(
    _: CurrentAdmin,
    db: AsyncSession = Depends(get_async_db),
) -> AdminSystemSchema:
    database_ok = True
    try:
        await db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        database_ok = False
    redis = get_redis()
    redis_enabled = redis is not None
    redis_ok = True
    poller_alive = False
    if redis is not None:
        try:
            await redis.ping()
            poller_alive = bool(
                await redis.exists("incidentflow:telegram:poller-heartbeat")
            )
        except Exception:
            redis_ok = False
    return AdminSystemSchema(
        database_ok=database_ok,
        redis_enabled=redis_enabled,
        redis_ok=redis_ok,
        telegram_poller_alive=poller_alive,
        checked_at=datetime.now(UTC),
    )


@router.get(
    "/audit",
    response_model=AdminAuditListSchema,
    status_code=status.HTTP_200_OK,
)
async def list_admin_audit(
    _: CurrentAdmin,
    service: AdminAuditServiceDep,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    admin_username: str | None = Query(None, max_length=100),
    action: str | None = Query(None, max_length=100),
    target_type: str | None = Query(None, max_length=50),
    target_id: str | None = Query(None, max_length=100),
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
) -> AdminAuditListSchema:
    entries, total = await service.list_entries(
        skip=skip,
        limit=limit,
        admin_username=admin_username,
        action=action,
        target_type=target_type,
        target_id=target_id,
        date_from=date_from,
        date_to=date_to,
    )
    return AdminAuditListSchema(
        items=[AdminAuditLogSchema.from_entity(entry) for entry in entries],
        total=total,
    )
