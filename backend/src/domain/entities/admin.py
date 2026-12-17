from dataclasses import dataclass
from datetime import datetime
from typing import Any
from uuid import UUID

from domain.entities.billing import BillingPayment
from domain.entities.incident import Incident
from domain.entities.monitor import Monitor
from domain.entities.status_page import StatusPage
from domain.entities.user import User
from domain.enums.billing import BillingPlan, SubscriptionStatus


@dataclass
class Admin:
    id: UUID | None = None
    username: str | None = None
    hashed_password: str | None = None
    is_owner: bool = False
    password: str | None = None
    new_password: str | None = None


@dataclass
class AdminAuditLog:
    id: UUID
    admin_id: UUID | None
    admin_username: str
    action: str
    target_type: str | None = None
    target_id: str | None = None
    payload: dict[str, Any] | None = None
    ip_address: str | None = None
    created_at: datetime | None = None


@dataclass(frozen=True)
class AdminOverview:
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


@dataclass(frozen=True)
class AdminUserView:
    user: User
    plan: BillingPlan
    subscription_status: SubscriptionStatus
    plan_expires_at: datetime | None
    telegram_linked: bool
    monitors_count: int
    status_pages_count: int


@dataclass(frozen=True)
class AdminPaymentView:
    payment: BillingPayment
    user: User | None


@dataclass(frozen=True)
class AdminMonitorItem:
    monitor: Monitor
    owner: User | None


@dataclass(frozen=True)
class AdminIncidentItem:
    incident: Incident
    monitor: Monitor | None
    owner: User | None


@dataclass(frozen=True)
class AdminStatusPageItem:
    page: StatusPage
    owner: User | None
    monitor_count: int
