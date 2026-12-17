from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from domain.entities.billing import BillingStatus, PlanDefinition
from domain.enums import BillingPlan, SubscriptionStatus


class PlanLimitsSchema(BaseModel):
    max_monitors: int
    max_status_pages: int


class BillingPlanSchema(BaseModel):
    id: BillingPlan
    name: str
    stars_price: int
    duration_days: int
    features: list[str]
    limits: PlanLimitsSchema

    @classmethod
    def from_definition(cls, plan: PlanDefinition) -> BillingPlanSchema:
        return cls(
            id=plan.id,
            name=plan.name,
            stars_price=plan.stars_price,
            duration_days=plan.duration_days,
            features=list(plan.features),
            limits=PlanLimitsSchema(
                max_monitors=plan.max_monitors,
                max_status_pages=plan.max_status_pages,
            ),
        )


class BillingStatusSchema(BaseModel):
    plan: BillingPlan
    status: SubscriptionStatus
    expires_at: datetime | None
    auto_renew: bool
    telegram_ready: bool
    limits: PlanLimitsSchema

    @classmethod
    def from_status(cls, status: BillingStatus) -> BillingStatusSchema:
        return cls(
            plan=status.plan,
            status=status.status,
            expires_at=status.expires_at,
            auto_renew=status.auto_renew,
            telegram_ready=status.telegram_ready,
            limits=PlanLimitsSchema(
                max_monitors=status.max_monitors,
                max_status_pages=status.max_status_pages,
            ),
        )


class BillingCheckoutSchema(BaseModel):
    plan_id: BillingPlan
    auto_renew: bool = False


class BillingCheckoutResponseSchema(BaseModel):
    payment_id: UUID
    invoice_url: str
    amount_stars: int
    currency: str = "XTR"


class BillingRefundSchema(BaseModel):
    payment_id: UUID = Field(description="Paid billing payment id to refund")
    reason: str = Field(
        min_length=3,
        max_length=500,
        description="Audit reason for the refund",
        examples=["Customer request"],
    )
