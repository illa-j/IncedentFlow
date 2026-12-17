from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import (
    BillingPaymentModel,
    UserModel,
    UserSubscriptionModel,
)
from domain.entities.billing import BillingPayment, UserSubscription
from domain.enums.billing import BillingPlan, PaymentStatus, SubscriptionStatus
from domain.exceptions import DatabaseError
from ports.repositories import (
    BillingPaymentRepositoryInterface,
    UserSubscriptionRepositoryInterface,
)

_PAYMENT_FIELDS = frozenset(
    {
        "status",
        "telegram_payment_charge_id",
        "provider_payment_charge_id",
        "is_recurring",
        "is_first_recurring",
        "subscription_expiration_date",
        "paid_at",
        "refunded_at",
    }
)

_SUBSCRIPTION_FIELDS = frozenset(
    {
        "plan",
        "status",
        "auto_renew",
        "telegram_payment_charge_id",
        "current_period_start",
        "current_period_end",
        "canceled_at",
    }
)


def _payment_value(field: str, value: object) -> object:
    if field == "status" and isinstance(value, PaymentStatus):
        return value.value
    return value


def _subscription_value(field: str, value: object) -> object:
    if field == "plan" and isinstance(value, BillingPlan):
        return value.value
    if field == "status" and isinstance(value, SubscriptionStatus):
        return value.value
    return value


class BillingPaymentRepository(BillingPaymentRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def create(self, payment: BillingPayment) -> BillingPayment:
        try:
            model = BillingPaymentModel.from_entity(payment)
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to create billing payment", cause=exc) from exc

    async def find_by_id(self, payment_id: uuid.UUID) -> BillingPayment | None:
        try:
            model = await self.db.get(BillingPaymentModel, payment_id)
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find billing payment", cause=exc) from exc

    async def find_by_payload(
        self, invoice_payload: str, *, for_update: bool = False
    ) -> BillingPayment | None:
        try:
            stmt = select(BillingPaymentModel).where(
                BillingPaymentModel.invoice_payload == invoice_payload
            )
            if for_update:
                stmt = stmt.with_for_update()
            model = await self.db.scalar(stmt)
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to find billing payment by payload", cause=exc
            ) from exc

    async def find_by_charge_id(
        self, telegram_payment_charge_id: str
    ) -> BillingPayment | None:
        try:
            model = await self.db.scalar(
                select(BillingPaymentModel).where(
                    BillingPaymentModel.telegram_payment_charge_id
                    == telegram_payment_charge_id
                )
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to find billing payment by charge id", cause=exc
            ) from exc

    async def update_by_id(
        self, payment_id: uuid.UUID, **fields: object
    ) -> BillingPayment | None:
        try:
            model = await self.db.get(BillingPaymentModel, payment_id)
            if model is None:
                return None
            for key, value in fields.items():
                if key in _PAYMENT_FIELDS:
                    setattr(model, key, _payment_value(key, value))
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to update billing payment", cause=exc) from exc

    @staticmethod
    def _admin_filters(
        *,
        status: PaymentStatus | None = None,
        plan: BillingPlan | None = None,
        user_id: uuid.UUID | None = None,
        search: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> list[object]:
        filters: list[object] = []
        if status is not None:
            filters.append(BillingPaymentModel.status == status.value)
        if plan is not None:
            filters.append(BillingPaymentModel.plan == plan.value)
        if user_id is not None:
            filters.append(BillingPaymentModel.user_id == user_id)
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(
                    BillingPaymentModel.invoice_payload.ilike(pattern),
                    BillingPaymentModel.telegram_payment_charge_id.ilike(pattern),
                    UserModel.username.ilike(pattern),
                    UserModel.first_name.ilike(pattern),
                    UserModel.last_name.ilike(pattern),
                    cast(UserModel.telegram_id, String).ilike(pattern),
                )
            )
        if date_from is not None:
            filters.append(BillingPaymentModel.created_at >= date_from)
        if date_to is not None:
            filters.append(BillingPaymentModel.created_at <= date_to)
        return filters

    async def list_admin(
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
    ) -> list[BillingPayment]:
        try:
            stmt = select(BillingPaymentModel).join(
                UserModel, BillingPaymentModel.user_id == UserModel.id
            )
            filters = self._admin_filters(
                status=status,
                plan=plan,
                user_id=user_id,
                search=search,
                date_from=date_from,
                date_to=date_to,
            )
            if filters:
                stmt = stmt.where(*filters)
            stmt = (
                stmt.order_by(
                    BillingPaymentModel.created_at.desc(),
                    BillingPaymentModel.id.desc(),
                )
                .offset(skip)
                .limit(limit)
            )
            result = await self.db.scalars(stmt)
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to list admin payments", cause=exc
            ) from exc

    async def count_admin(
        self,
        *,
        status: PaymentStatus | None = None,
        plan: BillingPlan | None = None,
        user_id: uuid.UUID | None = None,
        search: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> int:
        try:
            stmt = (
                select(func.count())
                .select_from(BillingPaymentModel)
                .join(UserModel, BillingPaymentModel.user_id == UserModel.id)
            )
            filters = self._admin_filters(
                status=status,
                plan=plan,
                user_id=user_id,
                search=search,
                date_from=date_from,
                date_to=date_to,
            )
            if filters:
                stmt = stmt.where(*filters)
            return int(await self.db.scalar(stmt) or 0)
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to count admin payments", cause=exc
            ) from exc


class UserSubscriptionRepository(UserSubscriptionRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def find_by_user_id(
        self, user_id: uuid.UUID, *, for_update: bool = False
    ) -> UserSubscription | None:
        try:
            stmt = select(UserSubscriptionModel).where(
                UserSubscriptionModel.user_id == user_id
            )
            if for_update:
                stmt = stmt.with_for_update()
            model = await self.db.scalar(stmt)
            return model.to_entity() if model else None
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to find user subscription", cause=exc
            ) from exc

    async def find_by_user_ids(
        self, user_ids: set[uuid.UUID]
    ) -> dict[uuid.UUID, UserSubscription]:
        if not user_ids:
            return {}
        try:
            result = await self.db.scalars(
                select(UserSubscriptionModel).where(
                    UserSubscriptionModel.user_id.in_(user_ids)
                )
            )
            return {
                model.user_id: model.to_entity() for model in result.all()
            }
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to find user subscriptions", cause=exc
            ) from exc

    async def create(self, subscription: UserSubscription) -> UserSubscription:
        try:
            model = UserSubscriptionModel.from_entity(subscription)
            self.db.add(model)
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to create user subscription", cause=exc
            ) from exc

    async def update_by_id(
        self, subscription_id: uuid.UUID, **fields: object
    ) -> UserSubscription | None:
        try:
            model = await self.db.get(UserSubscriptionModel, subscription_id)
            if model is None:
                return None
            for key, value in fields.items():
                if key in _SUBSCRIPTION_FIELDS:
                    setattr(model, key, _subscription_value(key, value))
            await self.db.flush()
            await self.db.refresh(model)
            return model.to_entity()
        except SQLAlchemyError as exc:
            raise DatabaseError(
                "Failed to update user subscription", cause=exc
            ) from exc
