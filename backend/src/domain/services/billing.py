from __future__ import annotations

import logging
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from domain.entities.admin import AdminPaymentView
from domain.entities.billing import (
    BillingPayment,
    BillingStatus,
    CheckoutResult,
    PaymentActivationResult,
    PlanDefinition,
    PreCheckoutDecision,
    UserSubscription,
)
from domain.enums.billing import BillingPlan, PaymentStatus, SubscriptionStatus
from domain.exceptions import (
    ConflictError,
    PaymentNotFoundError,
    PlanLimitExceededError,
    TelegramLinkRequiredError,
    UserBlockedError,
    UserNotFoundError,
    ValidationError,
)
from ports.repositories import (
    BillingPaymentRepositoryInterface,
    MonitorRepositoryInterface,
    StatusPageRepositoryInterface,
    TelegramChatRepositoryInterface,
    UserRepositoryInterface,
    UserSubscriptionRepositoryInterface,
)
from ports.services import TelegramBotApiInterface

logger = logging.getLogger(__name__)

STARS_CURRENCY = "XTR"
PLAN_DURATION_DAYS = 30
PLAN_DURATION_SECONDS = 30 * 24 * 60 * 60

PLAN_CATALOG: dict[BillingPlan, PlanDefinition] = {
    BillingPlan.starter: PlanDefinition(
        id=BillingPlan.starter,
        name="Starter",
        stars_price=0,
        duration_days=0,
        max_monitors=5,
        max_status_pages=1,
        features=(
            "5 monitors",
            "1 public Status Page",
            "Check intervals from 30 seconds",
            "Telegram incident alerts",
            "30-day raw check history",
        ),
    ),
    BillingPlan.pro: PlanDefinition(
        id=BillingPlan.pro,
        name="Pro",
        stars_price=190,
        duration_days=PLAN_DURATION_DAYS,
        max_monitors=25,
        max_status_pages=5,
        features=(
            "25 monitors",
            "5 public Status Pages",
            "Check intervals from 30 seconds",
            "Telegram incident alerts",
            "30-day raw + 400-day hourly history",
        ),
    ),
    BillingPlan.team: PlanDefinition(
        id=BillingPlan.team,
        name="Team",
        stars_price=490,
        duration_days=PLAN_DURATION_DAYS,
        max_monitors=100,
        max_status_pages=20,
        features=(
            "100 monitors",
            "20 public Status Pages",
            "Check intervals from 30 seconds",
            "Telegram incident alerts",
            "30-day raw + 400-day hourly history",
        ),
    ),
}


def _as_int(value: object) -> int | None:
    if isinstance(value, int) and not isinstance(value, bool):
        return value
    return None


def _as_str(value: object) -> str | None:
    return value if isinstance(value, str) else None


def _as_dict(value: object) -> dict[str, Any] | None:
    return value if isinstance(value, dict) else None


def _unix_to_datetime(value: object) -> datetime | None:
    timestamp = _as_int(value)
    if timestamp is None or timestamp <= 0:
        return None
    try:
        return datetime.fromtimestamp(timestamp, tz=UTC)
    except (OverflowError, OSError, ValueError):
        return None


class BillingService:
    def __init__(
        self,
        payment_repo: BillingPaymentRepositoryInterface,
        subscription_repo: UserSubscriptionRepositoryInterface,
        user_repo: UserRepositoryInterface,
        chat_repo: TelegramChatRepositoryInterface,
        monitor_repo: MonitorRepositoryInterface,
        status_page_repo: StatusPageRepositoryInterface,
        telegram_api: TelegramBotApiInterface,
    ) -> None:
        self.payment_repo = payment_repo
        self.subscription_repo = subscription_repo
        self.user_repo = user_repo
        self.chat_repo = chat_repo
        self.monitor_repo = monitor_repo
        self.status_page_repo = status_page_repo
        self.telegram_api = telegram_api

    async def list_plans(self) -> list[PlanDefinition]:
        return list(PLAN_CATALOG.values())

    async def get_status(self, user_id: uuid.UUID) -> BillingStatus:
        user = await self.user_repo.find_by_id(user_id)
        if user is None:
            raise UserNotFoundError
        now = datetime.now(UTC)
        subscription = await self.subscription_repo.find_by_user_id(user_id)
        active = (
            subscription is not None
            and subscription.status == SubscriptionStatus.active
            and subscription.current_period_end > now
        )
        if active and subscription is not None:
            plan = subscription.plan
            status = SubscriptionStatus.active
            expires_at: datetime | None = subscription.current_period_end
            auto_renew = subscription.auto_renew
        elif subscription is not None:
            plan = BillingPlan.starter
            status = SubscriptionStatus.expired
            expires_at = subscription.current_period_end
            auto_renew = False
        else:
            plan = BillingPlan.starter
            status = SubscriptionStatus.active
            expires_at = None
            auto_renew = False

        chat = await self.chat_repo.find_by_user_id(user_id)
        telegram_ready = user.telegram_id is not None or chat is not None
        definition = PLAN_CATALOG[plan]
        return BillingStatus(
            plan=plan,
            status=status,
            expires_at=expires_at,
            auto_renew=auto_renew,
            telegram_ready=telegram_ready,
            max_monitors=definition.max_monitors,
            max_status_pages=definition.max_status_pages,
        )

    async def create_checkout(
        self,
        user_id: uuid.UUID,
        plan_id: str,
        *,
        auto_renew: bool = False,
    ) -> CheckoutResult:
        if auto_renew:
            raise ValidationError(
                "auto_renew", "Recurring payments are not enabled yet."
            )
        try:
            plan = BillingPlan(plan_id)
        except ValueError as exc:
            raise ValidationError(
                "plan_id", "Unknown billing plan."
            ) from exc
        if plan == BillingPlan.starter:
            raise ValidationError(
                "plan_id", "The Starter plan is free and does not require checkout."
            )
        definition = PLAN_CATALOG[plan]
        user = await self.user_repo.find_by_id(user_id)
        if user is None:
            raise UserNotFoundError
        if user.is_blocked:
            raise UserBlockedError("Your IncidentFlow account is blocked.")
        current = await self.get_status(user_id)
        if not current.telegram_ready:
            raise TelegramLinkRequiredError
        if (
            current.status == SubscriptionStatus.active
            and current.plan.rank > plan.rank
        ):
            raise ConflictError(
                "You already have a higher plan active. "
                "Wait until it expires or upgrade to Team."
            )

        payload = f"pay_{secrets.token_hex(16)}"
        payment = await self.payment_repo.create(
            BillingPayment(
                id=uuid.uuid7(),
                user_id=user_id,
                plan=plan,
                amount_stars=definition.stars_price,
                currency=STARS_CURRENCY,
                status=PaymentStatus.pending,
                invoice_payload=payload,
            )
        )
        title = f"IncidentFlow {definition.name} — 30 days"
        description = (
            f"{definition.name} plan for {definition.duration_days} days: "
            f"{definition.max_monitors} monitors, "
            f"{definition.max_status_pages} public Status Pages and Telegram alerts."
        )
        try:
            invoice_url = await self.telegram_api.create_invoice_link(
                title=title,
                description=description,
                payload=payload,
                currency=STARS_CURRENCY,
                provider_token="",
                prices=[
                    {
                        "label": f"{definition.name} plan — 30 days",
                        "amount": definition.stars_price,
                    }
                ],
            )
        except Exception:
            await self.payment_repo.update_by_id(
                payment.id, status=PaymentStatus.failed
            )
            raise
        return CheckoutResult(payment=payment, invoice_url=invoice_url)

    async def _payer_matches(
        self, user_id: uuid.UUID, telegram_id: int | None, telegram_user_id: int
    ) -> bool:
        if telegram_id is not None and telegram_id == telegram_user_id:
            return True
        chat = await self.chat_repo.find_by_chat_id(telegram_user_id)
        if chat is not None and chat.user_id == user_id:
            return True
        linked = await self.chat_repo.find_by_user_id(user_id)
        return bool(
            linked is not None
            and linked.telegram_user_id == telegram_user_id
        )

    async def validate_pre_checkout(
        self, query: dict[str, Any]
    ) -> PreCheckoutDecision:
        currency = _as_str(query.get("currency"))
        total_amount = _as_int(query.get("total_amount"))
        invoice_payload = _as_str(query.get("invoice_payload"))
        from_user = _as_dict(query.get("from")) or {}
        telegram_user_id = _as_int(from_user.get("id"))
        if (
            currency is None
            or total_amount is None
            or not invoice_payload
            or telegram_user_id is None
        ):
            return PreCheckoutDecision(False, "Invalid payment request.")

        payment = await self.payment_repo.find_by_payload(invoice_payload)
        if payment is None:
            return PreCheckoutDecision(
                False, "This payment invoice is no longer available."
            )
        if payment.status != PaymentStatus.pending:
            return PreCheckoutDecision(
                False, "This payment has already been processed."
            )
        definition = PLAN_CATALOG.get(payment.plan)
        if (
            definition is None
            or currency != STARS_CURRENCY
            or payment.currency != STARS_CURRENCY
            or total_amount != payment.amount_stars
            or payment.amount_stars != definition.stars_price
        ):
            return PreCheckoutDecision(
                False,
                "The invoice amount is invalid. Please create a new invoice.",
            )

        user = await self.user_repo.find_by_id(payment.user_id)
        if user is None:
            return PreCheckoutDecision(False, "Account unavailable.")
        if user.is_blocked:
            return PreCheckoutDecision(False, "This account is blocked.")
        if not await self._payer_matches(
            user.id, user.telegram_id, telegram_user_id
        ):
            return PreCheckoutDecision(
                False, "This invoice belongs to a different Telegram account."
            )

        subscription = await self.subscription_repo.find_by_user_id(user.id)
        now = datetime.now(UTC)
        if (
            subscription is not None
            and subscription.status == SubscriptionStatus.active
            and subscription.current_period_end > now
            and subscription.plan.rank > payment.plan.rank
        ):
            return PreCheckoutDecision(
                False, "You already have a higher plan active."
            )
        return PreCheckoutDecision(True)

    async def complete_successful_payment(
        self,
        payment_data: dict[str, Any],
        *,
        telegram_user_id: int | None,
    ) -> PaymentActivationResult:
        charge_id = _as_str(payment_data.get("telegram_payment_charge_id"))
        invoice_payload = _as_str(payment_data.get("invoice_payload"))
        currency = _as_str(payment_data.get("currency"))
        total_amount = _as_int(payment_data.get("total_amount"))
        if (
            not charge_id
            or not invoice_payload
            or currency is None
            or total_amount is None
            or telegram_user_id is None
        ):
            return PaymentActivationResult(
                ok=False, error_message="Invalid payment payload."
            )

        existing_charge = await self.payment_repo.find_by_charge_id(charge_id)
        if existing_charge is not None:
            if existing_charge.status == PaymentStatus.paid:
                return PaymentActivationResult(
                    ok=True,
                    already_processed=True,
                    plan=existing_charge.plan,
                )
            return PaymentActivationResult(
                ok=False,
                error_message="This payment charge is already associated with another payment.",
            )

        payment = await self.payment_repo.find_by_payload(
            invoice_payload, for_update=True
        )
        if payment is None:
            return PaymentActivationResult(
                ok=False, error_message="Payment record not found."
            )
        if payment.status == PaymentStatus.paid:
            return PaymentActivationResult(
                ok=True, already_processed=True, plan=payment.plan
            )
        if payment.status != PaymentStatus.pending:
            return PaymentActivationResult(
                ok=False, error_message="Payment is not pending."
            )
        if (
            currency != STARS_CURRENCY
            or payment.currency != STARS_CURRENCY
            or total_amount != payment.amount_stars
        ):
            return PaymentActivationResult(
                ok=False, error_message="Payment amount or currency mismatch."
            )
        definition = PLAN_CATALOG.get(payment.plan)
        if definition is None or payment.amount_stars != definition.stars_price:
            return PaymentActivationResult(
                ok=False, error_message="Unknown billing plan."
            )

        user = await self.user_repo.find_by_id(payment.user_id)
        if user is None:
            return PaymentActivationResult(
                ok=False, error_message="Account unavailable."
            )
        if user.is_blocked:
            return PaymentActivationResult(
                ok=False, error_message="Account is blocked."
            )
        if not await self._payer_matches(
            user.id, user.telegram_id, telegram_user_id
        ):
            return PaymentActivationResult(
                ok=False, error_message="Payment belongs to another Telegram account."
            )

        now = datetime.now(UTC)
        duration = timedelta(days=definition.duration_days)
        subscription = await self.subscription_repo.find_by_user_id(
            payment.user_id, for_update=True
        )
        active_existing = (
            subscription is not None
            and subscription.status == SubscriptionStatus.active
            and subscription.current_period_end > now
        )
        expiration_date = _unix_to_datetime(
            payment_data.get("subscription_expiration_date")
        )
        is_recurring = bool(payment_data.get("is_recurring"))
        is_first_recurring = bool(payment_data.get("is_first_recurring"))

        if subscription is None:
            period_start = now
            period_end = now + duration
            if expiration_date is not None and expiration_date > period_end:
                period_end = expiration_date
            await self.subscription_repo.create(
                UserSubscription(
                    id=uuid.uuid7(),
                    user_id=payment.user_id,
                    plan=payment.plan,
                    status=SubscriptionStatus.active,
                    auto_renew=is_recurring or is_first_recurring,
                    telegram_payment_charge_id=charge_id,
                    current_period_start=period_start,
                    current_period_end=period_end,
                    canceled_at=None,
                )
            )
        else:
            if active_existing and subscription.plan == payment.plan:
                period_start = subscription.current_period_start
                period_end = subscription.current_period_end + duration
            else:
                period_start = now
                period_end = now + duration
            if expiration_date is not None and expiration_date > period_end:
                period_end = expiration_date
            await self.subscription_repo.update_by_id(
                subscription.id,
                plan=payment.plan,
                status=SubscriptionStatus.active,
                auto_renew=is_recurring or is_first_recurring,
                telegram_payment_charge_id=charge_id,
                current_period_start=period_start,
                current_period_end=period_end,
                canceled_at=None,
            )

        await self.payment_repo.update_by_id(
            payment.id,
            status=PaymentStatus.paid,
            telegram_payment_charge_id=charge_id,
            provider_payment_charge_id=_as_str(
                payment_data.get("provider_payment_charge_id")
            ),
            is_recurring=is_recurring,
            is_first_recurring=is_first_recurring,
            subscription_expiration_date=expiration_date,
            paid_at=now,
        )
        return PaymentActivationResult(
            ok=True,
            plan=payment.plan,
            expires_at=period_end,
        )

    async def refund_payment(self, payment_id: uuid.UUID) -> BillingPayment:
        payment = await self.payment_repo.find_by_id(payment_id)
        if payment is None:
            raise PaymentNotFoundError
        if payment.status != PaymentStatus.paid:
            raise ConflictError("Only paid payments can be refunded.")
        if not payment.telegram_payment_charge_id:
            raise ConflictError("Payment has no Telegram charge id.")
        user = await self.user_repo.find_by_id(payment.user_id)
        if user is None:
            raise ConflictError(
                "Payment user has no Telegram account for a Stars refund."
            )
        telegram_id = user.telegram_id
        if telegram_id is None:
            chat = await self.chat_repo.find_by_user_id(payment.user_id)
            telegram_id = chat.telegram_user_id if chat else None
        if telegram_id is None:
            raise ConflictError(
                "Payment user has no Telegram account for a Stars refund."
            )
        refunded = await self.telegram_api.refund_star_payment(
            telegram_id, payment.telegram_payment_charge_id
        )
        if not refunded:
            raise ConflictError("Telegram refused the refund request.")
        now = datetime.now(UTC)
        updated = await self.payment_repo.update_by_id(
            payment.id, status=PaymentStatus.refunded, refunded_at=now
        )
        if updated is None:
            raise PaymentNotFoundError
        subscription = await self.subscription_repo.find_by_user_id(
            payment.user_id, for_update=True
        )
        if (
            subscription is not None
            and subscription.status == SubscriptionStatus.active
            and subscription.telegram_payment_charge_id
            == payment.telegram_payment_charge_id
        ):
            await self.subscription_repo.update_by_id(
                subscription.id,
                plan=BillingPlan.starter,
                status=SubscriptionStatus.expired,
                auto_renew=False,
                current_period_end=now,
                canceled_at=now,
            )
        return updated

    async def list_payments(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        status: PaymentStatus | None = None,
        plan: BillingPlan | None = None,
        user_id: uuid.UUID | None = None,
        search: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> tuple[list[AdminPaymentView], int]:
        payments = await self.payment_repo.list_admin(
            skip=skip,
            limit=limit,
            status=status,
            plan=plan,
            user_id=user_id,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        total = await self.payment_repo.count_admin(
            status=status,
            plan=plan,
            user_id=user_id,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        users = await self.user_repo.find_by_ids(
            {payment.user_id for payment in payments}
        )
        users_by_id = {user.id: user for user in users}
        return (
            [
                AdminPaymentView(
                    payment=payment,
                    user=users_by_id.get(payment.user_id),
                )
                for payment in payments
            ],
            total,
        )

    async def get_payment_view(
        self, payment_id: uuid.UUID
    ) -> AdminPaymentView:
        payment = await self.payment_repo.find_by_id(payment_id)
        if payment is None:
            raise PaymentNotFoundError
        user = await self.user_repo.find_by_id(payment.user_id)
        return AdminPaymentView(payment=payment, user=user)

    async def ensure_can_create_monitor(self, user_id: uuid.UUID) -> None:
        status = await self.get_status(user_id)
        monitors = await self.monitor_repo.list_by_user(user_id, limit=1000)
        if len(monitors) >= status.max_monitors:
            plan_name = PLAN_CATALOG[status.plan].name
            raise PlanLimitExceededError(
                f"Monitor limit reached for the {plan_name} plan "
                f"({status.max_monitors}). Upgrade in Billing to add more monitors."
            )

    async def ensure_can_create_status_page(self, user_id: uuid.UUID) -> None:
        status = await self.get_status(user_id)
        pages = await self.status_page_repo.list_by_user(user_id)
        if len(pages) >= status.max_status_pages:
            plan_name = PLAN_CATALOG[status.plan].name
            raise PlanLimitExceededError(
                f"Status page limit reached for the {plan_name} plan "
                f"({status.max_status_pages}). Upgrade in Billing to add more status pages."
            )
