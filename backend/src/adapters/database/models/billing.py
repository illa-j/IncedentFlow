from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column

from adapters.database.models.base import Base, TimestampMixin
from adapters.database.types import UUID_PRIMARY_KEY
from domain.entities.billing import BillingPayment, UserSubscription
from domain.enums.billing import BillingPlan, PaymentStatus, SubscriptionStatus


class BillingPaymentModel(TimestampMixin, Base):
    __tablename__ = "billing_payments"
    __table_args__ = (
        CheckConstraint("amount_stars > 0", name="ck_billing_payments_amount_positive"),
        CheckConstraint("currency = 'XTR'", name="ck_billing_payments_currency_xtr"),
        Index("ix_billing_payments_user_status", "user_id", "status"),
    )

    id: Mapped[UUID_PRIMARY_KEY]
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    plan: Mapped[str] = mapped_column(String(16))
    amount_stars: Mapped[int] = mapped_column(Integer)
    currency: Mapped[str] = mapped_column(String(3), default="XTR", server_default="XTR")
    status: Mapped[str] = mapped_column(
        String(16), default=PaymentStatus.pending.value, server_default="pending"
    )
    invoice_payload: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    telegram_payment_charge_id: Mapped[str | None] = mapped_column(
        String(255), unique=True, nullable=True
    )
    provider_payment_charge_id: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )
    is_recurring: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false"
    )
    is_first_recurring: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false"
    )
    subscription_expiration_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    paid_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    refunded_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    def to_entity(self) -> BillingPayment:
        return BillingPayment(
            id=self.id,
            user_id=self.user_id,
            plan=BillingPlan(self.plan),
            amount_stars=self.amount_stars,
            currency=self.currency,
            status=PaymentStatus(self.status),
            invoice_payload=self.invoice_payload,
            telegram_payment_charge_id=self.telegram_payment_charge_id,
            provider_payment_charge_id=self.provider_payment_charge_id,
            is_recurring=self.is_recurring,
            is_first_recurring=self.is_first_recurring,
            subscription_expiration_date=self.subscription_expiration_date,
            paid_at=self.paid_at,
            refunded_at=self.refunded_at,
            created_at=self.created_at,
            updated_at=self.updated_at,
        )

    @classmethod
    def from_entity(cls, payment: BillingPayment) -> BillingPaymentModel:
        return cls(
            id=payment.id,
            user_id=payment.user_id,
            plan=payment.plan.value,
            amount_stars=payment.amount_stars,
            currency=payment.currency,
            status=payment.status.value,
            invoice_payload=payment.invoice_payload,
            telegram_payment_charge_id=payment.telegram_payment_charge_id,
            provider_payment_charge_id=payment.provider_payment_charge_id,
            is_recurring=payment.is_recurring,
            is_first_recurring=payment.is_first_recurring,
            subscription_expiration_date=payment.subscription_expiration_date,
            paid_at=payment.paid_at,
            refunded_at=payment.refunded_at,
        )


class UserSubscriptionModel(TimestampMixin, Base):
    __tablename__ = "user_subscriptions"

    id: Mapped[UUID_PRIMARY_KEY]
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True
    )
    plan: Mapped[str] = mapped_column(String(16))
    status: Mapped[str] = mapped_column(
        String(16), default=SubscriptionStatus.active.value, server_default="active"
    )
    auto_renew: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false"
    )
    telegram_payment_charge_id: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )
    current_period_start: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    current_period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    canceled_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    def to_entity(self) -> UserSubscription:
        return UserSubscription(
            id=self.id,
            user_id=self.user_id,
            plan=BillingPlan(self.plan),
            status=SubscriptionStatus(self.status),
            auto_renew=self.auto_renew,
            telegram_payment_charge_id=self.telegram_payment_charge_id,
            current_period_start=self.current_period_start,
            current_period_end=self.current_period_end,
            canceled_at=self.canceled_at,
            created_at=self.created_at,
            updated_at=self.updated_at,
        )

    @classmethod
    def from_entity(cls, subscription: UserSubscription) -> UserSubscriptionModel:
        return cls(
            id=subscription.id,
            user_id=subscription.user_id,
            plan=subscription.plan.value,
            status=subscription.status.value,
            auto_renew=subscription.auto_renew,
            telegram_payment_charge_id=subscription.telegram_payment_charge_id,
            current_period_start=subscription.current_period_start,
            current_period_end=subscription.current_period_end,
            canceled_at=subscription.canceled_at,
        )
