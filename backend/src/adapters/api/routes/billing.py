from fastapi import APIRouter, HTTPException, status

from adapters.api.dependencies import BillingServiceDep, VerifiedUser
from adapters.api.schemas import (
    BillingCheckoutResponseSchema,
    BillingCheckoutSchema,
    BillingPlanSchema,
    BillingStatusSchema,
)
from adapters.telegram import TelegramNotifyError

router = APIRouter(prefix="/billing", tags=["billing"])


@router.get(
    "/plans",
    response_model=list[BillingPlanSchema],
    status_code=status.HTTP_200_OK,
)
async def list_billing_plans(
    service: BillingServiceDep,
) -> list[BillingPlanSchema]:
    plans = await service.list_plans()
    return [BillingPlanSchema.from_definition(plan) for plan in plans]


@router.get(
    "/me",
    response_model=BillingStatusSchema,
    status_code=status.HTTP_200_OK,
)
async def get_billing_status(
    user: VerifiedUser,
    service: BillingServiceDep,
) -> BillingStatusSchema:
    billing = await service.get_status(user.id)
    return BillingStatusSchema.from_status(billing)


@router.post(
    "/checkout",
    response_model=BillingCheckoutResponseSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_billing_checkout(
    data: BillingCheckoutSchema,
    user: VerifiedUser,
    service: BillingServiceDep,
) -> BillingCheckoutResponseSchema:
    try:
        result = await service.create_checkout(
            user.id, data.plan_id.value, auto_renew=data.auto_renew
        )
    except TelegramNotifyError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "Telegram could not create the Stars invoice. "
                "Please try again in a moment."
            ),
        ) from exc
    return BillingCheckoutResponseSchema(
        payment_id=result.payment.id,
        invoice_url=result.invoice_url,
        amount_stars=result.payment.amount_stars,
        currency=result.payment.currency,
    )
