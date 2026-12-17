from abc import ABC, abstractmethod
from datetime import datetime
from uuid import UUID

from domain.entities.billing import BillingPayment, UserSubscription
from domain.enums.billing import BillingPlan, PaymentStatus


class BillingPaymentRepositoryInterface(ABC):
    @abstractmethod
    async def create(self, payment: BillingPayment) -> BillingPayment: ...

    @abstractmethod
    async def find_by_id(self, payment_id: UUID) -> BillingPayment | None: ...

    @abstractmethod
    async def find_by_payload(
        self, invoice_payload: str, *, for_update: bool = False
    ) -> BillingPayment | None: ...

    @abstractmethod
    async def find_by_charge_id(
        self, telegram_payment_charge_id: str
    ) -> BillingPayment | None: ...

    @abstractmethod
    async def update_by_id(
        self, payment_id: UUID, **fields: object
    ) -> BillingPayment | None: ...

    @abstractmethod
    async def list_admin(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        status: PaymentStatus | None = None,
        plan: BillingPlan | None = None,
        user_id: UUID | None = None,
        search: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> list[BillingPayment]: ...

    @abstractmethod
    async def count_admin(
        self,
        *,
        status: PaymentStatus | None = None,
        plan: BillingPlan | None = None,
        user_id: UUID | None = None,
        search: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> int: ...


class UserSubscriptionRepositoryInterface(ABC):
    @abstractmethod
    async def find_by_user_id(
        self, user_id: UUID, *, for_update: bool = False
    ) -> UserSubscription | None: ...

    @abstractmethod
    async def find_by_user_ids(
        self, user_ids: set[UUID]
    ) -> dict[UUID, UserSubscription]: ...

    @abstractmethod
    async def create(self, subscription: UserSubscription) -> UserSubscription: ...

    @abstractmethod
    async def update_by_id(
        self, subscription_id: UUID, **fields: object
    ) -> UserSubscription | None: ...
