from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Query, status

from adapters.api.dependencies import (
    MonitorServiceDep,
    VerifiedUser,
)
from adapters.api.schemas import (
    MessageResponse,
    MonitorCheckSchema,
    MonitorCreateSchema,
    MonitorDetailSchema,
    MonitorSchema,
    MonitorStatsResponseSchema,
    MonitorUpdateSchema,
)
from adapters.api.security.guard import security_decorator
from domain.enums import MonitorStatus

router = APIRouter(prefix="/monitors", tags=["monitors"])


@router.get(
    "",
    response_model=list[MonitorSchema],
    status_code=status.HTTP_200_OK,
)
async def list_monitors(
    user: VerifiedUser,
    service: MonitorServiceDep,
    status_filter: MonitorStatus | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None, max_length=120),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=100),
) -> list[MonitorSchema]:
    views = await service.list_monitors(
        user.id,
        status=status_filter,
        search=search,
        skip=skip,
        limit=limit,
    )
    return [MonitorSchema.from_view(view) for view in views]


@router.post(
    "",
    response_model=MonitorSchema,
    status_code=status.HTTP_201_CREATED,
)
# The monitor URL validator intentionally rejects private/localhost targets
# with a friendly 422. Guard's generic SSRF pattern would otherwise answer 400
# before validation runs (and count the attempt toward an IP ban).
@security_decorator.detection_exclusion(body_fields={"url"})
async def create_monitor(
    data: MonitorCreateSchema,
    user: VerifiedUser,
    service: MonitorServiceDep,
) -> MonitorSchema:
    monitor = await service.create_monitor(user.id, **data.model_dump())
    view = await service.get_monitor_view(user.id, monitor.id)
    return MonitorSchema.from_view(view)


@router.get(
    "/{monitor_id}",
    response_model=MonitorDetailSchema,
    status_code=status.HTTP_200_OK,
)
async def get_monitor(
    monitor_id: UUID,
    user: VerifiedUser,
    service: MonitorServiceDep,
) -> MonitorDetailSchema:
    view = await service.get_monitor_view(user.id, monitor_id)
    checks = await service.list_checks(
        user.id, monitor_id, range_key="30d", limit=20
    )
    return MonitorDetailSchema.from_view_and_checks(view, checks)


@router.patch(
    "/{monitor_id}",
    response_model=MonitorSchema,
    status_code=status.HTTP_200_OK,
)
@security_decorator.detection_exclusion(body_fields={"url"})
async def update_monitor(
    monitor_id: UUID,
    data: MonitorUpdateSchema,
    user: VerifiedUser,
    service: MonitorServiceDep,
) -> MonitorSchema:
    fields = data.model_dump(exclude_unset=True)
    await service.update_monitor(user.id, monitor_id, **fields)
    view = await service.get_monitor_view(user.id, monitor_id)
    return MonitorSchema.from_view(view)


@router.delete(
    "/{monitor_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_monitor(
    monitor_id: UUID,
    user: VerifiedUser,
    service: MonitorServiceDep,
) -> None:
    await service.delete_monitor(user.id, monitor_id)


@router.post(
    "/{monitor_id}/check",
    response_model=MessageResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def request_monitor_check(
    monitor_id: UUID,
    user: VerifiedUser,
    service: MonitorServiceDep,
) -> MessageResponse:
    await service.request_check(user.id, monitor_id)
    return MessageResponse(message="Check scheduled")


@router.get(
    "/{monitor_id}/checks",
    response_model=list[MonitorCheckSchema],
    status_code=status.HTTP_200_OK,
)
async def list_monitor_checks(
    monitor_id: UUID,
    user: VerifiedUser,
    service: MonitorServiceDep,
    range_key: Literal["1h", "24h", "7d", "30d"] = Query(
        default="24h", alias="range"
    ),
    limit: int = Query(default=200, ge=1, le=1000),
) -> list[MonitorCheckSchema]:
    checks = await service.list_checks(
        user.id,
        monitor_id,
        range_key=range_key,
        limit=limit,
    )
    return [MonitorCheckSchema.from_entity(check) for check in checks]


@router.get(
    "/{monitor_id}/stats",
    response_model=MonitorStatsResponseSchema,
    status_code=status.HTTP_200_OK,
)
async def get_monitor_stats(
    monitor_id: UUID,
    user: VerifiedUser,
    service: MonitorServiceDep,
    range_key: Literal["1h", "24h", "7d", "30d"] = Query(
        default="24h", alias="range"
    ),
) -> MonitorStatsResponseSchema:
    stats = await service.get_stats(
        user.id, monitor_id, range_key=range_key
    )
    return MonitorStatsResponseSchema.from_entity(stats)
