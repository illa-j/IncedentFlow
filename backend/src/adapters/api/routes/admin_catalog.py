from uuid import UUID

from fastapi import APIRouter, Query, status

from adapters.api.dependencies import AdminCatalogServiceDep, CurrentAdmin
from adapters.api.schemas import (
    AdminIncidentListSchema,
    AdminIncidentSchema,
    AdminMonitorListSchema,
    AdminMonitorSchema,
    AdminStatusPageListSchema,
    AdminStatusPageSchema,
)
from domain.enums import IncidentSeverity, IncidentStatus, MonitorStatus

router = APIRouter(prefix="/admin", tags=["admin-catalog"])


@router.get(
    "/monitors",
    response_model=AdminMonitorListSchema,
    status_code=status.HTTP_200_OK,
)
async def list_admin_monitors(
    _: CurrentAdmin,
    service: AdminCatalogServiceDep,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    status_filter: MonitorStatus | None = Query(default=None, alias="status"),
    user_id: UUID | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
) -> AdminMonitorListSchema:
    items, total = await service.list_monitors(
        skip=skip,
        limit=limit,
        status=status_filter,
        user_id=user_id,
        search=search,
    )
    return AdminMonitorListSchema(
        items=[AdminMonitorSchema.from_item(item) for item in items],
        total=total,
    )


@router.get(
    "/incidents",
    response_model=AdminIncidentListSchema,
    status_code=status.HTTP_200_OK,
)
async def list_admin_incidents(
    _: CurrentAdmin,
    service: AdminCatalogServiceDep,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    status_filter: IncidentStatus | None = Query(default=None, alias="status"),
    severity: IncidentSeverity | None = Query(default=None),
    user_id: UUID | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
) -> AdminIncidentListSchema:
    items, total = await service.list_incidents(
        skip=skip,
        limit=limit,
        status=status_filter,
        severity=severity,
        user_id=user_id,
        search=search,
    )
    return AdminIncidentListSchema(
        items=[AdminIncidentSchema.from_item(item) for item in items],
        total=total,
    )


@router.get(
    "/status-pages",
    response_model=AdminStatusPageListSchema,
    status_code=status.HTTP_200_OK,
)
async def list_admin_status_pages(
    _: CurrentAdmin,
    service: AdminCatalogServiceDep,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    user_id: UUID | None = Query(default=None),
    is_public: bool | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
) -> AdminStatusPageListSchema:
    items, total = await service.list_status_pages(
        skip=skip,
        limit=limit,
        user_id=user_id,
        is_public=is_public,
        search=search,
    )
    return AdminStatusPageListSchema(
        items=[AdminStatusPageSchema.from_item(item) for item in items],
        total=total,
    )
