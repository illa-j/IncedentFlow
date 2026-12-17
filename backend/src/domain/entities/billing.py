from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from domain.enums.billing import BillingPlan, PaymentStatus, SubscriptionStatus


@dataclass
class BillingPayment:
    id: UUID
    user_id: UUID
    plan: BillingPlan
    amount_stars: int
    currency: str
    status: PaymentStatus
    invoice_payload: str
    telegram_payment_charge_id: str | None = None
    provider_payment_charge_id: str | None = None
    is_recurring: bool = False
    is_first_recurring: bool = False
    subscription_expiration_date: datetime | None = None
    paid_at: datetime | None = None
    refunded_at: datetime | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


@dataclass
class UserSubscription:
    id: UUID
    user_id: UUID
    plan: BillingPlan
    status: SubscriptionStatus
    auto_renew: bool
    telegram_payment_charge_id: str | None
    current_period_start: datetime
    current_period_end: datetime
    canceled_at: datetime | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


@dataclass(frozen=True)
class PlanDefinition:
    id: BillingPlan
    name: str
    stars_price: int
    duration_days: int
    max_monitors: int
    max_status_pages: int
    features: tuple[str, ...]


@dataclass(frozen=True)
class BillingStatus:
    plan: BillingPlan
    status: SubscriptionStatus
    expires_at: datetime | None
    auto_renew: bool
    telegram_ready: bool
    max_monitors: int
    max_status_pages: int


@dataclass(frozen=True)
class CheckoutResult:
    payment: BillingPayment
    invoice_url: str


@dataclass(frozen=True)
class PreCheckoutDecision:
    ok: bool
    error_message: str | None = None


@dataclass(frozen=True)
class PaymentActivationResult:
    ok: bool
    already_processed: bool = False
    plan: BillingPlan | None = None
    expires_at: datetime | None = None
    error_message: str | None = None
