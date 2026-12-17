from fastapi import APIRouter, status

from adapters.api.dependencies import StatusPageServiceDep
from adapters.api.schemas import PublicStatusPageSchema

router = APIRouter(prefix="/public/status", tags=["public-status"])


@router.get(
    "/{slug}",
    response_model=PublicStatusPageSchema,
    status_code=status.HTTP_200_OK,
)
async def get_public_status_page(
    slug: str,
    service: StatusPageServiceDep,
) -> PublicStatusPageSchema:
    page = await service.get_public_page(slug)
    return PublicStatusPageSchema.from_public_page(page)
