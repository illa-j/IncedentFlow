from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel

from adapters.api.schemas.users import UserSchema
from domain.entities.admin import (
    AdminAuditLog,
    AdminIncidentItem,
    AdminMonitorItem,
    AdminOverview,
    AdminPaymentView,
    AdminStatusPageItem,
    AdminUserView,
)
from domain.enums import (
    BillingPlan,
    IncidentSeverity,
    IncidentStatus,
    MonitorStatus,
    PaymentStatus,
    SubscriptionStatus,
)


class AdminUserSchema(UserSchema):
    plan: BillingPlan
    subscription_status: SubscriptionStatus
    plan_expires_at: datetime | None
    telegram_linked: bool
    monitors_count: int
    status_pages_count: int

    @classmethod
    def from_view(cls, view: AdminUserView) -> AdminUserSchema:
        base = UserSchema.model_validate(view.user, from_attributes=True)
        return cls(
            **base.model_dump(exclude={"has_telegram", "has_google"}),
            plan=view.plan,
            subscription_status=view.subscription_status,
            plan_expires_at=view.plan_expires_at,
            telegram_linked=view.telegram_linked,
            monitors_count=view.monitors_count,
            status_pages_count=view.status_pages_count,
        )


class AdminOverviewSchema(BaseModel):
    users_total: int
    users_new_today: int
    users_blocked: int
    telegram_linked_users: int
    monitors_total: int
    monitors_down: int
    monitors_paused: int
    open_incidents: int
    status_pages_total: int
    status_pages_public: int
    active_pro_subscriptions: int
    active_team_subscriptions: int
    stars_paid_30d: int
    stars_refunded_30d: int
    payments_paid_30d: int

    @classmethod
    def from_entity(cls, overview: AdminOverview) -> AdminOverviewSchema:
        return cls(
            users_total=overview.users_total,
            users_new_today=overview.users_new_today,
            users_blocked=overview.users_blocked,
            telegram_linked_users=overview.telegram_linked_users,
            monitors_total=overview.monitors_total,
            monitors_down=overview.monitors_down,
            monitors_paused=overview.monitors_paused,
            open_incidents=overview.open_incidents,
            status_pages_total=overview.status_pages_total,
            status_pages_public=overview.status_pages_public,
            active_pro_subscriptions=overview.active_pro_subscriptions,
            active_team_subscriptions=overview.active_team_subscriptions,
            stars_paid_30d=overview.stars_paid_30d,
            stars_refunded_30d=overview.stars_refunded_30d,
            payments_paid_30d=overview.payments_paid_30d,
        )


class AdminOwnerSchema(BaseModel):
    id: UUID
    username: str | None = None
    first_name: str
    telegram_id: int | None = None
    google_email: str | None = None


class AdminPaymentSchema(BaseModel):
    id: UUID
    user_id: UUID
    user_name: str | None = None
    username: str | None = None
    telegram_id: int | None = None
    plan: BillingPlan
    amount_stars: int
    currency: str
    status: PaymentStatus
    is_recurring: bool
    is_first_recurring: bool
    telegram_payment_charge_id: str | None = None
    provider_payment_charge_id: str | None = None
    subscription_expiration_date: datetime | None = None
    paid_at: datetime | None = None
    refunded_at: datetime | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None

    @classmethod
    def from_view(cls, view: AdminPaymentView) -> AdminPaymentSchema:
        payment = view.payment
        user = view.user
        name = None
        if user is not None:
            name = (
                " ".join(
                    part
                    for part in (user.first_name, user.last_name)
                    if part and part.strip()
                ).strip()
                or user.first_name
            )
        return cls(
            id=payment.id,
            user_id=payment.user_id,
            user_name=name,
            username=user.username if user else None,
            telegram_id=user.telegram_id if user else None,
            plan=payment.plan,
            amount_stars=payment.amount_stars,
            currency=payment.currency,
            status=payment.status,
            is_recurring=payment.is_recurring,
            is_first_recurring=payment.is_first_recurring,
            telegram_payment_charge_id=payment.telegram_payment_charge_id,
            provider_payment_charge_id=payment.provider_payment_charge_id,
            subscription_expiration_date=payment.subscription_expiration_date,
            paid_at=payment.paid_at,
            refunded_at=payment.refunded_at,
            created_at=payment.created_at,
            updated_at=payment.updated_at,
        )


class AdminPaymentListSchema(BaseModel):
    items: list[AdminPaymentSchema]
    total: int


class AdminAuditLogSchema(BaseModel):
    id: UUID
    admin_id: UUID | None
    admin_username: str
    action: str
    target_type: str | None
    target_id: str | None
    payload: dict[str, Any] | None
    ip_address: str | None
    created_at: datetime | None

    @classmethod
    def from_entity(cls, entry: AdminAuditLog) -> AdminAuditLogSchema:
        return cls(
            id=entry.id,
            admin_id=entry.admin_id,
            admin_username=entry.admin_username,
            action=entry.action,
            target_type=entry.target_type,
            target_id=entry.target_id,
            payload=entry.payload,
            ip_address=entry.ip_address,
            created_at=entry.created_at,
        )


class AdminAuditListSchema(BaseModel):
    items: list[AdminAuditLogSchema]
    total: int


class AdminMonitorSchema(BaseModel):
    id: UUID
    owner: AdminOwnerSchema | None
    name: str
    url: str
    method: str
    expected_status: int
    interval_seconds: int
    timeout_seconds: int
    is_active: bool
    status: MonitorStatus
    consecutive_failures: int
    failure_threshold: int
    last_status_code: int | None
    last_latency_ms: int | None
    last_error: str | None
    last_checked_at: datetime | None
    next_check_at: datetime
    created_at: datetime | None
    updated_at: datetime | None

    @classmethod
    def from_item(cls, item: AdminMonitorItem) -> AdminMonitorSchema:
        monitor = item.monitor
        owner = item.owner
        return cls(
            id=monitor.id,
            owner=(
                AdminOwnerSchema(
                    id=owner.id,
                    username=owner.username,
                    first_name=owner.first_name,
                    telegram_id=owner.telegram_id,
                    google_email=owner.google_email,
                )
                if owner
                else None
            ),
            name=monitor.name,
            url=monitor.url,
            method=monitor.method,
            expected_status=monitor.expected_status,
            interval_seconds=monitor.interval_seconds,
            timeout_seconds=monitor.timeout_seconds,
            is_active=monitor.is_active,
            status=monitor.status,
            consecutive_failures=monitor.consecutive_failures,
            failure_threshold=monitor.failure_threshold,
            last_status_code=monitor.last_status_code,
            last_latency_ms=monitor.last_latency_ms,
            last_error=monitor.last_error,
            last_checked_at=monitor.last_checked_at,
            next_check_at=monitor.next_check_at,
            created_at=monitor.created_at,
            updated_at=monitor.updated_at,
        )


class AdminMonitorListSchema(BaseModel):
    items: list[AdminMonitorSchema]
    total: int


class AdminIncidentSchema(BaseModel):
    id: UUID
    monitor_id: UUID
    monitor_name: str | None
    owner: AdminOwnerSchema | None
    title: str
    severity: IncidentSeverity
    status: IncidentStatus
    source: str
    started_at: datetime
    resolved_at: datetime | None
    acknowledged_at: datetime | None
    created_at: datetime | None
    updated_at: datetime | None

    @classmethod
    def from_item(cls, item: AdminIncidentItem) -> AdminIncidentSchema:
        incident = item.incident
        monitor = item.monitor
        owner = item.owner
        return cls(
            id=incident.id,
            monitor_id=incident.monitor_id,
            monitor_name=monitor.name if monitor else None,
            owner=(
                AdminOwnerSchema(
                    id=owner.id,
                    username=owner.username,
                    first_name=owner.first_name,
                    telegram_id=owner.telegram_id,
                    google_email=owner.google_email,
                )
                if owner
                else None
            ),
            title=incident.title,
            severity=incident.severity,
            status=incident.status,
            source=incident.source.value,
            started_at=incident.started_at,
            resolved_at=incident.resolved_at,
            acknowledged_at=incident.acknowledged_at,
            created_at=incident.created_at,
            updated_at=incident.updated_at,
        )


class AdminIncidentListSchema(BaseModel):
    items: list[AdminIncidentSchema]
    total: int


class AdminStatusPageSchema(BaseModel):
    id: UUID
    owner: AdminOwnerSchema | None
    slug: str
    title: str
    description: str | None
    is_public: bool
    monitor_count: int
    created_at: datetime | None
    updated_at: datetime | None

    @classmethod
    def from_item(cls, item: AdminStatusPageItem) -> AdminStatusPageSchema:
        page = item.page
        owner = item.owner
        return cls(
            id=page.id,
            owner=(
                AdminOwnerSchema(
                    id=owner.id,
                    username=owner.username,
                    first_name=owner.first_name,
                    telegram_id=owner.telegram_id,
                    google_email=owner.google_email,
                )
                if owner
                else None
            ),
            slug=page.slug,
            title=page.title,
            description=page.description,
            is_public=page.is_public,
            monitor_count=item.monitor_count,
            created_at=page.created_at,
            updated_at=page.updated_at,
        )


class AdminStatusPageListSchema(BaseModel):
    items: list[AdminStatusPageSchema]
    total: int


class AdminSystemSchema(BaseModel):
    database_ok: bool
    redis_enabled: bool
    redis_ok: bool
    telegram_poller_alive: bool
    checked_at: datetime
