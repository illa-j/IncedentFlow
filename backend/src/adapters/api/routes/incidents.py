from uuid import UUID

from fastapi import APIRouter, Query, status

from adapters.api.dependencies import (
    IncidentServiceDep,
    MonitorServiceDep,
    VerifiedUser,
)
from adapters.api.schemas import (
    IncidentCreateSchema,
    IncidentDetailSchema,
    IncidentSchema,
    IncidentUpdateCreateSchema,
)
from domain.enums import IncidentSeverity, IncidentStatus

router = APIRouter(prefix="/incidents", tags=["incidents"])
monitor_incidents_router = APIRouter(prefix="/monitors", tags=["incidents"])


@router.get(
    "",
    response_model=list[IncidentSchema],
    status_code=status.HTTP_200_OK,
)
async def list_incidents(
    user: VerifiedUser,
    service: IncidentServiceDep,
    status_filter: IncidentStatus | None = Query(default=None, alias="status"),
    severity: IncidentSeverity | None = Query(default=None),
    monitor_id: UUID | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=100),
) -> list[IncidentSchema]:
    items = await service.list_incidents(
        user.id,
        status=status_filter,
        severity=severity,
        monitor_id=monitor_id,
        skip=skip,
        limit=limit,
    )
    return [IncidentSchema.from_with_monitor(item) for item in items]


@router.get(
    "/{incident_id}",
    response_model=IncidentDetailSchema,
    status_code=status.HTTP_200_OK,
)
async def get_incident(
    incident_id: UUID,
    user: VerifiedUser,
    service: IncidentServiceDep,
) -> IncidentDetailSchema:
    detail = await service.get_incident(user.id, incident_id)
    return IncidentDetailSchema.from_detail(detail)


@router.post(
    "/{incident_id}/updates",
    response_model=IncidentDetailSchema,
    status_code=status.HTTP_201_CREATED,
)
async def add_incident_update(
    incident_id: UUID,
    data: IncidentUpdateCreateSchema,
    user: VerifiedUser,
    service: IncidentServiceDep,
) -> IncidentDetailSchema:
    detail = await service.add_update(
        user.id,
        incident_id,
        message=data.message,
        status=data.status,
    )
    return IncidentDetailSchema.from_detail(detail)


@monitor_incidents_router.post(
    "/{monitor_id}/incidents",
    response_model=IncidentDetailSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_manual_incident(
    monitor_id: UUID,
    data: IncidentCreateSchema,
    user: VerifiedUser,
    incident_service: IncidentServiceDep,
    monitor_service: MonitorServiceDep,
) -> IncidentDetailSchema:
    await monitor_service.get_monitor(user.id, monitor_id)
    detail = await incident_service.create_manual_incident(
        user.id,
        monitor_id,
        title=data.title,
        severity=data.severity,
        message=data.message,
    )
    return IncidentDetailSchema.from_detail(detail)
