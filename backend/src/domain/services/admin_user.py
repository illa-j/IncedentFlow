import logging
from datetime import UTC, datetime
from uuid import UUID

from domain.entities import AdminUserView, User
from domain.enums.billing import BillingPlan, SubscriptionStatus
from domain.exceptions import UserNotFoundError
from ports.repositories import (
    MonitorRepositoryInterface,
    StatusPageRepositoryInterface,
    TelegramChatRepositoryInterface,
    UserRefreshTokenRepositoryInterface,
    UserRepositoryInterface,
    UserSubscriptionRepositoryInterface,
)
from ports.services import AdminUserServiceInterface

logger = logging.getLogger(__name__)


class AdminUserService(AdminUserServiceInterface):
    def __init__(
        self,
        user_repo: UserRepositoryInterface,
        user_refresh_repo: UserRefreshTokenRepositoryInterface | None = None,
        subscription_repo: UserSubscriptionRepositoryInterface | None = None,
        monitor_repo: MonitorRepositoryInterface | None = None,
        status_page_repo: StatusPageRepositoryInterface | None = None,
        chat_repo: TelegramChatRepositoryInterface | None = None,
    ) -> None:
        self.user_repo = user_repo
        self.user_refresh_repo = user_refresh_repo
        self.subscription_repo = subscription_repo
        self.monitor_repo = monitor_repo
        self.status_page_repo = status_page_repo
        self.chat_repo = chat_repo

    async def list_users(
        self,
        skip: int = 0,
        limit: int = 100,
        search: str | None = None,
        language_code: str | None = None,
        is_blocked: bool | None = None,
        sort_by: str | None = None,
        sort_order: str = "desc",
    ) -> list[User]:
        if search or language_code or is_blocked is not None or sort_by:
            return await self.user_repo.search(
                skip=skip,
                limit=limit,
                search=search,
                language_code=language_code,
                is_blocked=is_blocked,
                sort_by=sort_by,
                sort_order=sort_order,
            )
        return await self.user_repo.list(skip=skip, limit=limit)

    async def count_users(
        self,
        search: str | None = None,
        language_code: str | None = None,
        is_blocked: bool | None = None,
    ) -> int:
        if search or language_code or is_blocked is not None:
            return await self.user_repo.count_search(
                search=search, language_code=language_code, is_blocked=is_blocked
            )
        return await self.user_repo.count()

    async def get_user(self, user_id: UUID) -> User:
        user = await self.user_repo.find_by_id(user_id)
        if not user:
            raise UserNotFoundError
        return user

    async def _build_views(self, users: list[User]) -> list[AdminUserView]:
        if not users:
            return []
        user_ids = {user.id for user in users}
        subscriptions = (
            await self.subscription_repo.find_by_user_ids(user_ids)
            if self.subscription_repo is not None
            else {}
        )
        monitor_counts = (
            await self.monitor_repo.count_by_user_ids(user_ids)
            if self.monitor_repo is not None
            else {}
        )
        page_counts = (
            await self.status_page_repo.count_by_user_ids(user_ids)
            if self.status_page_repo is not None
            else {}
        )
        chats = (
            await self.chat_repo.find_by_user_ids(user_ids)
            if self.chat_repo is not None
            else {}
        )
        now = datetime.now(UTC)
        views: list[AdminUserView] = []
        for user in users:
            subscription = subscriptions.get(user.id)
            if (
                subscription is not None
                and subscription.status == SubscriptionStatus.active
                and subscription.current_period_end > now
            ):
                plan = subscription.plan
                subscription_status = SubscriptionStatus.active
                expires_at: datetime | None = subscription.current_period_end
            elif subscription is not None:
                plan = BillingPlan.starter
                subscription_status = SubscriptionStatus.expired
                expires_at = subscription.current_period_end
            else:
                plan = BillingPlan.starter
                subscription_status = SubscriptionStatus.active
                expires_at = None
            telegram_linked = user.telegram_id is not None or user.id in chats
            views.append(
                AdminUserView(
                    user=user,
                    plan=plan,
                    subscription_status=subscription_status,
                    plan_expires_at=expires_at,
                    telegram_linked=telegram_linked,
                    monitors_count=monitor_counts.get(user.id, 0),
                    status_pages_count=page_counts.get(user.id, 0),
                )
            )
        return views

    async def list_user_views(
        self,
        skip: int = 0,
        limit: int = 100,
        search: str | None = None,
        language_code: str | None = None,
        is_blocked: bool | None = None,
        sort_by: str | None = None,
        sort_order: str = "desc",
    ) -> list[AdminUserView]:
        users = await self.list_users(
            skip=skip,
            limit=limit,
            search=search,
            language_code=language_code,
            is_blocked=is_blocked,
            sort_by=sort_by,
            sort_order=sort_order,
        )
        return await self._build_views(users)

    async def get_user_view(self, user_id: UUID) -> AdminUserView:
        user = await self.get_user(user_id)
        views = await self._build_views([user])
        return views[0]

    async def update_user(self, user_id: UUID, data: dict, actor: str = "") -> User:
        user = await self.user_repo.find_by_id(user_id)
        if not user:
            raise UserNotFoundError

        allowed = {
            "username",
            "first_name",
            "last_name",
            "language_code",
            "photo_url",
            "is_blocked",
        }
        fields = {key: value for key, value in data.items() if key in allowed}
        # `first_name` and `is_blocked` are non-nullable columns. An explicit
        # JSON null means "no change" for them rather than a database error.
        for field in ("first_name", "is_blocked"):
            if field in fields and fields[field] is None:
                fields.pop(field)
        if not fields:
            return user

        updated = await self.user_repo.update_by_id(user_id, **fields)
        if not updated:
            raise UserNotFoundError

        if "is_blocked" in fields and bool(fields["is_blocked"]) != user.is_blocked:
            if bool(fields["is_blocked"]) and self.user_refresh_repo:
                # A blocked account must lose its active sessions immediately.
                await self.user_refresh_repo.delete_by_user_id(user_id)
            logger.info(
                "admin_user_block_changed actor=%s user_id=%s old=%s new=%s",
                actor or "unknown",
                user_id,
                user.is_blocked,
                bool(fields["is_blocked"]),
            )
        return updated

    async def delete_user(self, user_id: UUID) -> None:
        user = await self.user_repo.find_by_id(user_id)
        if not user:
            raise UserNotFoundError

        if self.user_refresh_repo:
            await self.user_refresh_repo.delete_by_user_id(user_id)

        deleted = await self.user_repo.delete_by_id(user_id)
        if not deleted:
            raise UserNotFoundError
