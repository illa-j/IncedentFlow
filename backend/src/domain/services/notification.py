import uuid

from domain.entities.incident import Incident
from domain.entities.monitor import Monitor
from domain.entities.user import User
from domain.services.telegram_keyboards import (
    opened_incident_keyboard,
    resolved_incident_keyboard,
    view_incident_keyboard,
)
from ports.repositories import (
    IncidentRepositoryInterface,
    MonitorRepositoryInterface,
    NotificationDeliveryRepositoryInterface,
    TelegramChatRepositoryInterface,
    UserRepositoryInterface,
)
from ports.services import (
    NotificationServiceInterface,
    TelegramNotifierInterface,
)


class NotificationService(NotificationServiceInterface):
    def __init__(
        self,
        incident_repo: IncidentRepositoryInterface,
        monitor_repo: MonitorRepositoryInterface,
        user_repo: UserRepositoryInterface,
        delivery_repo: NotificationDeliveryRepositoryInterface,
        notifier: TelegramNotifierInterface,
        *,
        chat_repo: TelegramChatRepositoryInterface | None = None,
        public_app_url: str = "http://localhost:8081",
    ) -> None:
        self.incident_repo = incident_repo
        self.monitor_repo = monitor_repo
        self.user_repo = user_repo
        self.delivery_repo = delivery_repo
        self.notifier = notifier
        self.chat_repo = chat_repo
        self.public_app_url = public_app_url.rstrip("/")

    @staticmethod
    def _build_text(
        event: str,
        incident: Incident,
        monitor: Monitor,
        update_message: str | None = None,
    ) -> str:
        if event == "opened":
            details = incident.title
            if monitor.last_error:
                details += f"\n{monitor.last_error}"
            text = (
                f"🔴 {monitor.name} is down\n"
                f"{monitor.url}\n"
                f"{details}\n"
                f"Incident: {incident.id}"
            )
        elif event == "resolved":
            text = (
                f"✅ {monitor.name} recovered\n"
                f"{monitor.url}\n"
                f"Incident: {incident.id}"
            )
        elif event == "manual_update":
            body = update_message or f"Incident status: {incident.status}."
            text = (
                f"Incident update: {incident.title}\n"
                f"{monitor.name} — {monitor.url}\n"
                f"{body}"
            )
        else:
            text = (
                f"Incident {incident.id}: {incident.title}\n"
                f"{monitor.name} — {monitor.url}"
            )
        return text[:4000]

    def _build_reply_markup(
        self, event: str, incident: Incident
    ) -> dict[str, object] | None:
        if event == "opened":
            return opened_incident_keyboard(
                incident.id,
                self.public_app_url,
                acknowledged=incident.acknowledged_at is not None,
            )
        if event == "resolved":
            return resolved_incident_keyboard(
                incident.id, self.public_app_url
            )
        return view_incident_keyboard(incident.id, self.public_app_url)

    async def _resolve_chat_id(
        self, user: User
    ) -> tuple[str, int | None]:
        if user.is_blocked:
            return "skipped_blocked", None

        linked_chat = (
            await self.chat_repo.find_by_user_id(user.id)
            if self.chat_repo is not None
            else None
        )
        if linked_chat is not None:
            if not linked_chat.notifications_enabled:
                return "skipped_notifications_disabled", None
            return "ok", linked_chat.chat_id

        # Legacy fallback for accounts that signed in through Telegram before
        # the bot chat-linking table existed. Private chat id == user id.
        # Explicit /unlink sets this flag so the fallback cannot re-enable
        # alerts behind the user's back.
        if user.telegram_alerts_disabled:
            return "skipped_notifications_disabled", None
        if user.telegram_id is None:
            return "skipped_no_telegram", None
        return "ok", user.telegram_id

    async def send_incident_alert(
        self,
        incident_id: uuid.UUID,
        event: str,
        *,
        dedup_key: str | None = None,
        update_id: uuid.UUID | None = None,
    ) -> str:
        key = dedup_key or f"incident:{incident_id}:{event}"
        if update_id is not None and dedup_key is None:
            key = f"incident:{incident_id}:update:{update_id}"
        if await self.delivery_repo.exists(key):
            return "duplicate"

        incident = await self.incident_repo.find_by_id(incident_id)
        if incident is None:
            return "skipped_incident_missing"
        monitor = await self.monitor_repo.find_by_id(incident.monitor_id)
        if monitor is None:
            return "skipped_monitor_missing"
        user: User | None = await self.user_repo.find_by_id(monitor.user_id)
        if user is None:
            return "skipped_no_telegram"

        update_message: str | None = None
        if event == "manual_update":
            if update_id is None:
                return "skipped_update_missing"
            update = await self.incident_repo.find_update_by_id(update_id)
            if update is None:
                return "skipped_update_missing"
            update_message = update.message

        resolution, chat_id = await self._resolve_chat_id(user)
        if resolution != "ok" or chat_id is None:
            return resolution

        text = self._build_text(
            event, incident, monitor, update_message=update_message
        )
        await self.notifier.send_message(
            chat_id,
            text,
            reply_markup=self._build_reply_markup(event, incident),
        )
        await self.delivery_repo.create(incident.id, key, event)
        return "sent"
