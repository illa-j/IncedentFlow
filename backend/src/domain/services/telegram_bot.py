from __future__ import annotations

import logging
import uuid
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from domain.entities.incident import IncidentUpdate
from domain.entities.telegram import TelegramChat
from domain.entities.user import User
from domain.enums import AuthorType, IncidentStatus
from domain.security import TokenManager
from domain.services.billing import BillingService
from domain.services.monitor_views import load_monitor_views
from domain.services.telegram_keyboards import (
    TEXT_BUTTON_COMMANDS,
    main_reply_keyboard,
    opened_incident_keyboard,
    resolved_incident_keyboard,
)
from ports.repositories import (
    IncidentRepositoryInterface,
    MonitorRepositoryInterface,
    MonitorStatsRepositoryInterface,
    TelegramChatRepositoryInterface,
    TelegramLinkTokenRepositoryInterface,
    UserRepositoryInterface,
)
from ports.services import TelegramBotApiInterface

logger = logging.getLogger(__name__)

HELP_TEXT = (
    "IncidentFlow bot commands:\n"
    "/status — monitor and incident summary\n"
    "/monitors — your monitors and their current status\n"
    "/incidents — open incidents\n"
    "/stop — pause Telegram alerts in this chat\n"
    "/resume — resume Telegram alerts\n"
    "/unlink — disconnect this chat from IncidentFlow\n"
    "/help — show this help\n\n"
    "Use the buttons below for quick access."
)

COMMANDS = [
    {"command": "start", "description": "Connect this chat to IncidentFlow"},
    {"command": "status", "description": "Show monitor and incident summary"},
    {"command": "monitors", "description": "List your monitors"},
    {"command": "incidents", "description": "List open incidents"},
    {"command": "stop", "description": "Pause Telegram alerts"},
    {"command": "resume", "description": "Resume Telegram alerts"},
    {"command": "unlink", "description": "Disconnect this chat"},
    {"command": "help", "description": "Show available commands"},
]


def _as_int(value: object) -> int | None:
    if isinstance(value, int) and not isinstance(value, bool):
        return value
    return None


def _as_str(value: object) -> str | None:
    return value if isinstance(value, str) else None


def _as_dict(value: object) -> dict[str, Any] | None:
    return value if isinstance(value, dict) else None


class TelegramBotService:
    def __init__(
        self,
        chat_repo: TelegramChatRepositoryInterface,
        link_token_repo: TelegramLinkTokenRepositoryInterface,
        user_repo: UserRepositoryInterface,
        monitor_repo: MonitorRepositoryInterface,
        monitor_stats_repo: MonitorStatsRepositoryInterface,
        incident_repo: IncidentRepositoryInterface,
        telegram_api: TelegramBotApiInterface,
        *,
        public_app_url: str = "http://localhost:8081",
        billing_service: BillingService | None = None,
    ) -> None:
        self.chat_repo = chat_repo
        self.link_token_repo = link_token_repo
        self.user_repo = user_repo
        self.monitor_repo = monitor_repo
        self.monitor_stats_repo = monitor_stats_repo
        self.incident_repo = incident_repo
        self.telegram_api = telegram_api
        self.public_app_url = public_app_url.rstrip("/")
        self.billing_service = billing_service

    async def handle_update(self, update: dict[str, Any]) -> None:
        pre_checkout_query = _as_dict(update.get("pre_checkout_query"))
        if pre_checkout_query is not None:
            await self._handle_pre_checkout_query(pre_checkout_query)
            return
        message = _as_dict(update.get("message"))
        if message is not None:
            await self._handle_message(message)
            return
        callback_query = _as_dict(update.get("callback_query"))
        if callback_query is not None:
            await self._handle_callback_query(callback_query)

    async def _reply(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> None:
        await self.telegram_api.send_message(
            chat_id, text, reply_markup=reply_markup
        )

    async def _handle_pre_checkout_query(
        self, query: dict[str, Any]
    ) -> None:
        query_id = _as_str(query.get("id"))
        if not query_id:
            return
        ok = False
        error_message: str | None = "Payments are not configured."
        if self.billing_service is not None:
            try:
                decision = await self.billing_service.validate_pre_checkout(query)
                ok = decision.ok
                error_message = decision.error_message
            except Exception:
                logger.exception("Failed to validate Telegram pre-checkout query")
                error_message = "Unable to verify the payment. Please try again."
        try:
            await self.telegram_api.answer_pre_checkout_query(
                query_id,
                ok=ok,
                error_message=None if ok else error_message,
            )
        except Exception:
            logger.warning(
                "Failed to answer Telegram pre-checkout query", exc_info=True
            )

    async def _handle_successful_payment(
        self,
        chat_id: int,
        from_user: dict[str, Any],
        payment_data: dict[str, Any],
    ) -> None:
        if self.billing_service is None:
            logger.warning("Received Telegram payment without billing service")
            return
        telegram_user_id = _as_int(from_user.get("id"))
        result = await self.billing_service.complete_successful_payment(
            payment_data, telegram_user_id=telegram_user_id
        )
        if not result.ok:
            logger.warning(
                "Telegram payment was not activated: %s", result.error_message
            )
            return
        if result.already_processed:
            return
        plan_name = result.plan.value.capitalize() if result.plan else "paid"
        expiry = (
            result.expires_at.strftime("%Y-%m-%d %H:%M UTC")
            if result.expires_at is not None
            else "the end of the period"
        )
        try:
            await self._reply(
                chat_id,
                f"✅ Payment received. Your IncidentFlow {plan_name} plan is "
                f"active until {expiry}.",
            )
        except Exception:
            # The payment is already activated in the DB; a failed receipt
            # message must not roll the activation back.
            logger.warning(
                "Failed to send Telegram payment confirmation", exc_info=True
            )

    async def _welcome(
        self, chat_id: int, *, notifications_enabled: bool
    ) -> None:
        await self._reply(
            chat_id,
            f"Telegram is connected to IncidentFlow.\n\n{HELP_TEXT}",
            reply_markup=main_reply_keyboard(
                notifications_enabled=notifications_enabled
            ),
        )

    async def _send_help(self, chat_id: int) -> None:
        chat = await self.chat_repo.find_by_chat_id(chat_id)
        await self._reply(
            chat_id,
            HELP_TEXT,
            reply_markup=main_reply_keyboard(
                notifications_enabled=(
                    chat.notifications_enabled if chat is not None else None
                )
            ),
        )

    async def _not_connected(self, chat_id: int) -> None:
        await self._reply(
            chat_id,
            "This Telegram chat is not connected to IncidentFlow yet.\n\n"
            f"Sign in at {self.public_app_url}/login, open the console, connect "
            "Telegram, then press Start here again.",
            reply_markup=main_reply_keyboard(notifications_enabled=None),
        )

    async def _linked_user(self, chat_id: int) -> tuple[TelegramChat, User] | None:
        chat = await self.chat_repo.find_by_chat_id(chat_id)
        if chat is None:
            await self._not_connected(chat_id)
            return None
        user = await self.user_repo.find_by_id(chat.user_id)
        if user is None:
            await self._reply(chat_id, "Account unavailable.")
            return None
        if user.is_blocked:
            await self._reply(chat_id, "Your IncidentFlow account is blocked.")
            return None
        return chat, user

    async def _handle_message(self, message: dict[str, Any]) -> None:
        chat = _as_dict(message.get("chat"))
        from_user = _as_dict(message.get("from"))
        if chat is None or from_user is None:
            return
        if chat.get("type") != "private":
            return
        chat_id = _as_int(chat.get("id"))
        telegram_user_id = _as_int(from_user.get("id"))
        if chat_id is None or telegram_user_id is None:
            return
        successful_payment = _as_dict(message.get("successful_payment"))
        if successful_payment is not None:
            await self._handle_successful_payment(
                chat_id, from_user, successful_payment
            )
            return
        text = _as_str(message.get("text"))
        if text is None:
            return

        payload = ""
        stripped = text.strip()
        if stripped.startswith("/"):
            parts = stripped.split(maxsplit=1)
            command = parts[0].split("@", 1)[0].lower()
            payload = parts[1].strip() if len(parts) > 1 else ""
        else:
            command = TEXT_BUTTON_COMMANDS.get(stripped.lower(), "/help")

        await self.chat_repo.touch_last_seen(chat_id, datetime.now(UTC))

        username = _as_str(from_user.get("username"))
        first_name = _as_str(from_user.get("first_name"))
        if command == "/start":
            if payload:
                await self._start_with_token(
                    chat_id,
                    telegram_user_id,
                    username,
                    first_name,
                    payload,
                )
            else:
                await self._start_plain(
                    chat_id, telegram_user_id, username, first_name
                )
            return

        if command == "/help":
            await self._send_help(chat_id)
            return
        if command == "/unlink":
            await self._unlink(chat_id)
            return

        if command not in {
            "/status",
            "/monitors",
            "/incidents",
            "/stop",
            "/resume",
        }:
            await self._send_help(chat_id)
            return

        linked = await self._linked_user(chat_id)
        if linked is None:
            return
        chat_record, user = linked
        if command == "/stop":
            await self.chat_repo.set_notifications_by_user_id(user.id, False)
            await self._reply(
                chat_id,
                "Incident alerts are paused. Use /resume to turn them back on.",
                reply_markup=main_reply_keyboard(notifications_enabled=False),
            )
            return
        if command == "/resume":
            await self.chat_repo.set_notifications_by_user_id(user.id, True)
            await self._reply(
                chat_id,
                "Incident alerts are active again.",
                reply_markup=main_reply_keyboard(notifications_enabled=True),
            )
            return
        if command == "/status":
            await self._send_status(
                chat_id,
                user,
                notifications_enabled=chat_record.notifications_enabled,
            )
            return
        if command == "/monitors":
            await self._send_monitors(
                chat_id,
                user,
                notifications_enabled=chat_record.notifications_enabled,
            )
            return
        await self._send_incidents(
            chat_id,
            user,
            notifications_enabled=chat_record.notifications_enabled,
        )

    async def _start_plain(
        self,
        chat_id: int,
        telegram_user_id: int,
        username: str | None,
        first_name: str | None,
    ) -> None:
        existing = await self.chat_repo.find_by_chat_id(chat_id)
        if existing is not None:
            await self._welcome(
                chat_id,
                notifications_enabled=existing.notifications_enabled,
            )
            return

        user = await self.user_repo.find_by_telegram_id(telegram_user_id)
        if user is None:
            await self._not_connected(chat_id)
            return
        if user.is_blocked:
            await self._reply(chat_id, "Your IncidentFlow account is blocked.")
            return
        await self.chat_repo.replace_for_user(
            user_id=user.id,
            chat_id=chat_id,
            telegram_user_id=telegram_user_id,
            username=username,
            first_name=first_name,
            linked_at=datetime.now(UTC),
            notifications_enabled=True,
        )
        await self.user_repo.update_by_id(
            user.id, telegram_alerts_disabled=False
        )
        await self._welcome(chat_id, notifications_enabled=True)

    async def _start_with_token(
        self,
        chat_id: int,
        telegram_user_id: int,
        username: str | None,
        first_name: str | None,
        payload: str,
    ) -> None:
        now = datetime.now(UTC)
        token = await self.link_token_repo.find_valid_by_hash(
            TokenManager.hash_token(payload), now
        )
        if token is None:
            await self._reply(
                chat_id,
                "This connect link is invalid or has expired. Create a new one in the IncidentFlow console.",
            )
            return
        user = await self.user_repo.find_by_id(token.user_id)
        if user is None:
            await self._reply(chat_id, "Account unavailable.")
            return
        if user.is_blocked:
            await self._reply(chat_id, "Your IncidentFlow account is blocked.")
            return
        consumed = await self.link_token_repo.consume(token.id, now)
        if not consumed:
            await self._reply(
                chat_id,
                "This connect link has already been used. Create a new one in the IncidentFlow console.",
            )
            return
        await self.chat_repo.replace_for_user(
            user_id=user.id,
            chat_id=chat_id,
            telegram_user_id=telegram_user_id,
            username=username,
            first_name=first_name,
            linked_at=now,
            notifications_enabled=True,
        )
        await self.user_repo.update_by_id(
            user.id, telegram_alerts_disabled=False
        )
        await self._welcome(chat_id, notifications_enabled=True)

    async def _unlink(self, chat_id: int) -> None:
        chat = await self.chat_repo.find_by_chat_id(chat_id)
        if chat is None:
            await self._not_connected(chat_id)
            return
        deleted = await self.chat_repo.delete_by_chat_id(chat_id)
        if not deleted:
            await self._not_connected(chat_id)
            return
        await self.user_repo.update_by_id(
            chat.user_id, telegram_alerts_disabled=True
        )
        await self._reply(
            chat_id,
            "Telegram has been disconnected from IncidentFlow. Use the console to connect it again.",
            reply_markup=main_reply_keyboard(notifications_enabled=None),
        )

    async def _send_status(
        self,
        chat_id: int,
        user: User,
        *,
        notifications_enabled: bool,
    ) -> None:
        monitors = await self.monitor_repo.list_by_user(user.id, limit=100)
        counts: dict[str, int] = {}
        for monitor in monitors:
            key = monitor.status.value
            counts[key] = counts.get(key, 0) + 1
        incidents = await self.incident_repo.list_for_user(user.id, limit=100)
        open_count = sum(
            1 for incident in incidents if incident.resolved_at is None
        )
        lines = [
            "IncidentFlow status",
            f"Monitors: {len(monitors)}",
            "  operational: {} · degraded: {} · down: {} · pending: {}".format(
                counts.get("operational", 0),
                counts.get("degraded", 0),
                counts.get("down", 0),
                counts.get("pending", 0),
            ),
            f"Open incidents: {open_count}",
            f"Console: {self.public_app_url}/console",
        ]
        await self._reply(
            chat_id,
            "\n".join(lines),
            reply_markup=main_reply_keyboard(
                notifications_enabled=notifications_enabled
            ),
        )

    async def _send_monitors(
        self,
        chat_id: int,
        user: User,
        *,
        notifications_enabled: bool,
    ) -> None:
        monitors = await self.monitor_repo.list_by_user(user.id, limit=11)
        keyboard = main_reply_keyboard(
            notifications_enabled=notifications_enabled
        )
        if not monitors:
            await self._reply(
                chat_id,
                "No monitors yet.\nAdd one in the console: "
                f"{self.public_app_url}/console",
                reply_markup=keyboard,
            )
            return
        total_extra = max(0, len(monitors) - 10)
        visible = monitors[:10]
        views = await load_monitor_views(visible, self.monitor_stats_repo)
        lines = ["Your monitors:"]
        for index, view in enumerate(views, start=1):
            monitor = view.monitor
            uptime = (
                f" · uptime 24h {view.uptime_24h:.2f}%"
                if view.uptime_24h is not None
                else ""
            )
            lines.append(
                f"{index}. {monitor.name} — {monitor.status}{uptime}\n"
                f"   {self.public_app_url}/console/monitors/{monitor.id}"
            )
        if total_extra:
            lines.append(f"…and {total_extra} more in the console.")
        await self._reply(
            chat_id, "\n".join(lines)[:4000], reply_markup=keyboard
        )

    async def _send_incidents(
        self,
        chat_id: int,
        user: User,
        *,
        notifications_enabled: bool,
    ) -> None:
        incidents = await self.incident_repo.list_for_user(user.id, limit=100)
        keyboard = main_reply_keyboard(
            notifications_enabled=notifications_enabled
        )
        open_incidents = [
            incident
            for incident in incidents
            if incident.resolved_at is None
            and incident.status != IncidentStatus.resolved
        ]
        if not open_incidents:
            await self._reply(
                chat_id, "No open incidents. 🎉", reply_markup=keyboard
            )
            return
        visible = open_incidents[:10]
        monitors = await self.monitor_repo.find_by_ids(
            {incident.monitor_id for incident in visible}
        )
        monitor_names = {monitor.id: monitor.name for monitor in monitors}
        lines = ["Open incidents:"]
        for index, incident in enumerate(visible, start=1):
            monitor_name = monitor_names.get(
                incident.monitor_id, "Unknown monitor"
            )
            lines.append(
                f"{index}. {incident.title} — {monitor_name}\n"
                f"   {incident.severity} · {incident.status} · started "
                f"{incident.started_at.isoformat()}\n"
                f"   {self.public_app_url}/console/incidents/{incident.id}"
            )
        if len(open_incidents) > 10:
            lines.append(
                f"…and {len(open_incidents) - 10} more in the console."
            )
        await self._reply(
            chat_id, "\n".join(lines)[:4000], reply_markup=keyboard
        )

    async def _answer(
        self,
        callback_query_id: str,
        text: str,
        *,
        show_alert: bool = False,
    ) -> None:
        try:
            await self.telegram_api.answer_callback_query(
                callback_query_id, text=text, show_alert=show_alert
            )
        except Exception:
            # The incident action has already been applied; a transient failure
            # to show the toast must not roll the transaction back.
            logger.warning(
                "Failed to answer Telegram callback query", exc_info=True
            )

    async def _edit_alert(
        self,
        chat_id: int,
        message_id: int,
        text: str,
        reply_markup: dict[str, object] | None,
    ) -> None:
        try:
            await self.telegram_api.edit_message_text(
                chat_id, message_id, text[:4000], reply_markup=reply_markup
            )
        except Exception:
            # Old/deleted messages can no longer be edited; the action itself
            # is still valid and should be committed.
            logger.warning(
                "Failed to edit Telegram alert message", exc_info=True
            )

    async def _handle_callback_query(
        self, callback_query: dict[str, Any]
    ) -> None:
        callback_id = _as_str(callback_query.get("id"))
        if not callback_id:
            return
        data = _as_str(callback_query.get("data"))
        if not data:
            await self._answer(
                callback_id, "Unsupported action.", show_alert=True
            )
            return
        message = _as_dict(callback_query.get("message"))
        chat = _as_dict(message.get("chat")) if message else None
        if message is None or chat is None:
            await self._answer(
                callback_id, "Unsupported action.", show_alert=True
            )
            return
        if chat.get("type") != "private":
            await self._answer(
                callback_id,
                "Incident actions are only available in a private chat with the bot.",
                show_alert=True,
            )
            return
        chat_id = _as_int(chat.get("id"))
        message_id = _as_int(message.get("message_id"))
        if chat_id is None or message_id is None:
            await self._answer(
                callback_id, "Unsupported action.", show_alert=True
            )
            return
        existing_text = _as_str(message.get("text")) or ""

        parts = data.split(":", 2)
        if len(parts) != 3 or parts[0] != "incident":
            await self._answer(
                callback_id, "Unsupported action.", show_alert=True
            )
            return
        _, action, raw_incident_id = parts
        if action not in {"ack", "resolve"}:
            await self._answer(
                callback_id, "Unsupported action.", show_alert=True
            )
            return
        try:
            incident_id = UUID(raw_incident_id)
        except ValueError:
            await self._answer(
                callback_id, "Unsupported action.", show_alert=True
            )
            return

        chat_record = await self.chat_repo.find_by_chat_id(chat_id)
        if chat_record is None:
            await self._answer(
                callback_id,
                "This chat is not connected to IncidentFlow.",
                show_alert=True,
            )
            return
        user = await self.user_repo.find_by_id(chat_record.user_id)
        if user is None or user.is_blocked:
            await self._answer(
                callback_id, "Account unavailable.", show_alert=True
            )
            return
        incident = await self.incident_repo.find_for_user(
            incident_id, chat_record.user_id
        )
        if incident is None:
            await self._answer(
                callback_id,
                "You don't have access to this incident.",
                show_alert=True,
            )
            return
        monitor = await self.monitor_repo.find_by_id(incident.monitor_id)
        if monitor is None:
            await self._answer(
                callback_id,
                "You don't have access to this incident.",
                show_alert=True,
            )
            return

        now = datetime.now(UTC)
        if action == "ack":
            if (
                incident.resolved_at is not None
                or incident.status == IncidentStatus.resolved
            ):
                await self._answer(
                    callback_id, "Incident is already resolved."
                )
                return
            if incident.acknowledged_at is not None:
                if not existing_text.endswith("Acknowledged."):
                    await self._edit_alert(
                        chat_id,
                        message_id,
                        f"{existing_text}\n\nAcknowledged.".strip(),
                        opened_incident_keyboard(
                            incident.id,
                            self.public_app_url,
                            acknowledged=True,
                        ),
                    )
                await self._answer(callback_id, "Already acknowledged.")
                return
            await self.incident_repo.update_incident(
                incident.id, acknowledged_at=now
            )
            await self.incident_repo.add_update(
                IncidentUpdate(
                    id=uuid.uuid7(),
                    incident_id=incident.id,
                    status=None,
                    message="Acknowledged via Telegram.",
                    author_type=AuthorType.user,
                    author_id=chat_record.user_id,
                    created_at=now,
                )
            )
            await self._edit_alert(
                chat_id,
                message_id,
                f"{existing_text}\n\nAcknowledged.".strip(),
                opened_incident_keyboard(
                    incident.id, self.public_app_url, acknowledged=True
                ),
            )
            await self._answer(callback_id, "Incident acknowledged.")
            return

        if (
            incident.resolved_at is not None
            or incident.status == IncidentStatus.resolved
        ):
            await self._answer(callback_id, "Incident is already resolved.")
            return
        await self.incident_repo.update_incident(
            incident.id,
            status=IncidentStatus.resolved,
            resolved_at=now,
        )
        await self.incident_repo.add_update(
            IncidentUpdate(
                id=uuid.uuid7(),
                incident_id=incident.id,
                status=IncidentStatus.resolved,
                message="Resolved via Telegram.",
                author_type=AuthorType.user,
                author_id=chat_record.user_id,
                created_at=now,
            )
        )
        await self._edit_alert(
            chat_id,
            message_id,
            f"✅ {monitor.name} is resolved\n{monitor.url}\nIncident: {incident.id}\n\n"
            "Resolved via Telegram.",
            resolved_incident_keyboard(incident.id, self.public_app_url),
        )
        await self._answer(callback_id, "Incident resolved.")
