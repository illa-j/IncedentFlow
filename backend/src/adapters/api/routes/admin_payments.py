from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Query, status

from adapters.api.dependencies import BillingServiceDep, CurrentAdmin
from adapters.api.schemas import AdminPaymentListSchema, AdminPaymentSchema
from domain.enums.billing import BillingPlan, PaymentStatus

router = APIRouter(prefix="/admin/payments", tags=["admin-payments"])


@router.get(
    "",
    response_model=AdminPaymentListSchema,
    status_code=status.HTTP_200_OK,
)
async def list_admin_payments(
    _: CurrentAdmin,
    service: BillingServiceDep,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    status_filter: PaymentStatus | None = Query(default=None, alias="status"),
    plan: BillingPlan | None = Query(default=None),
    user_id: UUID | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
) -> AdminPaymentListSchema:
    views, total = await service.list_payments(
        skip=skip,
        limit=limit,
        status=status_filter,
        plan=plan,
        user_id=user_id,
        search=search,
        date_from=date_from,
        date_to=date_to,
    )
    return AdminPaymentListSchema(
        items=[AdminPaymentSchema.from_view(view) for view in views],
        total=total,
    )


@router.get(
    "/{payment_id}",
    response_model=AdminPaymentSchema,
    status_code=status.HTTP_200_OK,
)
async def get_admin_payment(
    payment_id: UUID,
    _: CurrentAdmin,
    service: BillingServiceDep,
) -> AdminPaymentSchema:
    view = await service.get_payment_view(payment_id)
    return AdminPaymentSchema.from_view(view)
