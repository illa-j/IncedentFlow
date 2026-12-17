from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy import exists, func, or_, select
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import (
    BillingPaymentModel,
    IncidentModel,
    MonitorModel,
    StatusPageModel,
    TelegramChatModel,
    UserModel,
    UserSubscriptionModel,
)
from domain.entities.admin import AdminOverview
from domain.enums import IncidentStatus, MonitorStatus
from domain.enums.billing import PaymentStatus, SubscriptionStatus
from domain.exceptions import DatabaseError
from ports.repositories.admin_audit import AdminDashboardRepositoryInterface


class AdminDashboardRepository(AdminDashboardRepositoryInterface):
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def _count(self, stmt) -> int:
        return int(await self.db.scalar(stmt) or 0)

    async def get_overview(self, now: datetime) -> AdminOverview:
        try:
            day_start = now.astimezone(UTC).replace(
                hour=0, minute=0, second=0, microsecond=0
            )
            cutoff = now - timedelta(days=30)
            users_total = await self._count(
                select(func.count()).select_from(UserModel)
            )
            users_new_today = await self._count(
                select(func.count())
                .select_from(UserModel)
                .where(UserModel.created_at >= day_start)
            )
            users_blocked = await self._count(
                select(func.count())
                .select_from(UserModel)
                .where(UserModel.is_blocked.is_(True))
            )
            telegram_linked_users = await self._count(
                select(func.count())
                .select_from(UserModel)
                .where(
                    or_(
                        UserModel.telegram_id.is_not(None),
                        exists(
                            select(TelegramChatModel.id).where(
                                TelegramChatModel.user_id == UserModel.id
                            )
                        ),
                    )
                )
            )
            monitors_total = await self._count(
                select(func.count()).select_from(MonitorModel)
            )
            monitors_down = await self._count(
                select(func.count())
                .select_from(MonitorModel)
                .where(MonitorModel.status == MonitorStatus.down.value)
            )
            monitors_paused = await self._count(
                select(func.count())
                .select_from(MonitorModel)
                .where(MonitorModel.is_active.is_(False))
            )
            open_incidents = await self._count(
                select(func.count())
                .select_from(IncidentModel)
                .where(
                    IncidentModel.resolved_at.is_(None),
                    IncidentModel.status != IncidentStatus.resolved.value,
                )
            )
            status_pages_total = await self._count(
                select(func.count()).select_from(StatusPageModel)
            )
            status_pages_public = await self._count(
                select(func.count())
                .select_from(StatusPageModel)
                .where(StatusPageModel.is_public.is_(True))
            )
            subscription_rows = await self.db.execute(
                select(
                    UserSubscriptionModel.plan,
                    func.count(UserSubscriptionModel.id),
                )
                .where(
                    UserSubscriptionModel.status
                    == SubscriptionStatus.active.value,
                    UserSubscriptionModel.current_period_end > now,
                )
                .group_by(UserSubscriptionModel.plan)
            )
            active_by_plan = {
                str(plan): int(count)
                for plan, count in subscription_rows.all()
            }
            payments_paid_30d = await self._count(
                select(func.count())
                .select_from(BillingPaymentModel)
                .where(
                    BillingPaymentModel.status == PaymentStatus.paid.value,
                    BillingPaymentModel.paid_at >= cutoff,
                )
            )
            stars_paid_30d = await self._count(
                select(
                    func.coalesce(
                        func.sum(BillingPaymentModel.amount_stars), 0
                    )
                )
                .select_from(BillingPaymentModel)
                .where(
                    BillingPaymentModel.status == PaymentStatus.paid.value,
                    BillingPaymentModel.paid_at >= cutoff,
                )
            )
            stars_refunded_30d = await self._count(
                select(
                    func.coalesce(
                        func.sum(BillingPaymentModel.amount_stars), 0
                    )
                )
                .select_from(BillingPaymentModel)
                .where(
                    BillingPaymentModel.status
                    == PaymentStatus.refunded.value,
                    BillingPaymentModel.refunded_at >= cutoff,
                )
            )
            return AdminOverview(
                users_total=users_total,
                users_new_today=users_new_today,
                users_blocked=users_blocked,
                telegram_linked_users=telegram_linked_users,
                monitors_total=monitors_total,
                monitors_down=monitors_down,
                monitors_paused=monitors_paused,
                open_incidents=open_incidents,
                status_pages_total=status_pages_total,
                status_pages_public=status_pages_public,
                active_pro_subscriptions=active_by_plan.get("pro", 0),
                active_team_subscriptions=active_by_plan.get("team", 0),
                stars_paid_30d=stars_paid_30d,
                stars_refunded_30d=stars_refunded_30d,
                payments_paid_30d=payments_paid_30d,
            )
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to load admin overview", cause=exc) from exc
