from enum import StrEnum


class BillingPlan(StrEnum):
    starter = "starter"
    pro = "pro"
    team = "team"

    @property
    def rank(self) -> int:
        return {
            BillingPlan.starter: 0,
            BillingPlan.pro: 1,
            BillingPlan.team: 2,
        }[self]


class PaymentStatus(StrEnum):
    pending = "pending"
    paid = "paid"
    failed = "failed"
    expired = "expired"
    refunded = "refunded"


class SubscriptionStatus(StrEnum):
    active = "active"
    canceled = "canceled"
    expired = "expired"
