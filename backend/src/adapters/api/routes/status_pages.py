from uuid import UUID

from fastapi import APIRouter, status

from adapters.api.dependencies import StatusPageServiceDep, VerifiedUser
from adapters.api.schemas import (
    StatusPageCreateSchema,
    StatusPageMonitorLinkSchema,
    StatusPageSchema,
    StatusPageUpdateSchema,
)

router = APIRouter(prefix="/status-pages", tags=["status-pages"])


@router.get(
    "",
    response_model=list[StatusPageSchema],
    status_code=status.HTTP_200_OK,
)
async def list_status_pages(
    user: VerifiedUser,
    service: StatusPageServiceDep,
) -> list[StatusPageSchema]:
    pages = await service.list_pages(user.id)
    return [StatusPageSchema.from_with_monitors(page) for page in pages]


@router.post(
    "",
    response_model=StatusPageSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_status_page(
    data: StatusPageCreateSchema,
    user: VerifiedUser,
    service: StatusPageServiceDep,
) -> StatusPageSchema:
    page = await service.create_page(
        user.id,
        title=data.title,
        slug=data.slug,
        description=data.description,
        is_public=data.is_public,
    )
    return StatusPageSchema.from_with_monitors(page)


@router.get(
    "/{page_id}",
    response_model=StatusPageSchema,
    status_code=status.HTTP_200_OK,
)
async def get_status_page(
    page_id: UUID,
    user: VerifiedUser,
    service: StatusPageServiceDep,
) -> StatusPageSchema:
    page = await service.get_page(user.id, page_id)
    return StatusPageSchema.from_with_monitors(page)


@router.patch(
    "/{page_id}",
    response_model=StatusPageSchema,
    status_code=status.HTTP_200_OK,
)
async def update_status_page(
    page_id: UUID,
    data: StatusPageUpdateSchema,
    user: VerifiedUser,
    service: StatusPageServiceDep,
) -> StatusPageSchema:
    page = await service.update_page(
        user.id, page_id, **data.model_dump(exclude_unset=True)
    )
    return StatusPageSchema.from_with_monitors(page)


@router.delete(
    "/{page_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_status_page(
    page_id: UUID,
    user: VerifiedUser,
    service: StatusPageServiceDep,
) -> None:
    await service.delete_page(user.id, page_id)


@router.post(
    "/{page_id}/monitors",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def attach_status_page_monitor(
    page_id: UUID,
    data: StatusPageMonitorLinkSchema,
    user: VerifiedUser,
    service: StatusPageServiceDep,
) -> None:
    await service.attach_monitor(user.id, page_id, data.monitor_id)


@router.delete(
    "/{page_id}/monitors/{monitor_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def detach_status_page_monitor(
    page_id: UUID,
    monitor_id: UUID,
    user: VerifiedUser,
    service: StatusPageServiceDep,
) -> None:
    await service.detach_monitor(user.id, page_id, monitor_id)
