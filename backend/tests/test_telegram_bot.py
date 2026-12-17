from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from sqlalchemy import select

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import (
    TelegramChatModel,
    TelegramLinkTokenModel,
    UserModel,
)
from adapters.database.repositories import (
    IncidentRepository,
    MonitorRepository,
    TelegramChatRepository,
    TelegramLinkTokenRepository,
)
from adapters.wiring import (
    build_telegram_bot_service,
    build_telegram_link_service,
)
from domain.entities.incident import Incident
from domain.entities.monitor import Monitor
from domain.entities.telegram import TelegramLinkToken
from domain.enums import (
    IncidentSeverity,
    IncidentSource,
    IncidentStatus,
    MonitorStatus,
)
from domain.exceptions import TelegramChatNotFoundError
from domain.security import TokenManager
from ports.services import (
    TelegramBotApiInterface,
    TelegramNotifierInterface,
)


class FakeTelegramApi(TelegramBotApiInterface):
    def __init__(self) -> None:
        self.sent: list[dict[str, Any]] = []
        self.edited: list[dict[str, Any]] = []
        self.answers: list[dict[str, Any]] = []

    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> int | None:
        self.sent.append(
            {"chat_id": chat_id, "text": text, "reply_markup": reply_markup}
        )
        return len(self.sent)

    async def edit_message_text(
        self,
        chat_id: int,
        message_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> None:
        self.edited.append(
            {
                "chat_id": chat_id,
                "message_id": message_id,
                "text": text,
                "reply_markup": reply_markup,
            }
        )

    async def answer_callback_query(
        self,
        callback_query_id: str,
        *,
        text: str | None = None,
        show_alert: bool = False,
    ) -> None:
        self.answers.append(
            {
                "id": callback_query_id,
                "text": text,
                "show_alert": show_alert,
            }
        )

    async def get_updates(
        self,
        offset: int,
        timeout: int,
        allowed_updates: list[str] | None = None,
    ) -> list[dict[str, Any]]:
        return []

    async def delete_webhook(self, drop_pending_updates: bool = False) -> bool:
        return True

    async def get_webhook_info(self) -> dict[str, Any]:
        return {}

    async def set_my_commands(
        self, commands: list[dict[str, str]]
    ) -> bool:
        return True

    async def create_invoice_link(
        self,
        *,
        title: str,
        description: str,
        payload: str,
        currency: str,
        prices: list[dict[str, object]],
        provider_token: str = "",
        subscription_period: int | None = None,
    ) -> str:
        self.invoices = getattr(self, "invoices", [])
        self.invoices.append(
            {
                "title": title,
                "description": description,
                "payload": payload,
                "currency": currency,
                "prices": prices,
                "provider_token": provider_token,
                "subscription_period": subscription_period,
            }
        )
        return f"https://t.me/invoice/{len(self.invoices)}"

    async def answer_pre_checkout_query(
        self,
        pre_checkout_query_id: str,
        *,
        ok: bool,
        error_message: str | None = None,
    ) -> None:
        self.pre_checkout_answers = getattr(self, "pre_checkout_answers", [])
        self.pre_checkout_answers.append(
            {
                "id": pre_checkout_query_id,
                "ok": ok,
                "error_message": error_message,
            }
        )

    async def refund_star_payment(
        self, user_id: int, telegram_payment_charge_id: str
    ) -> bool:
        self.refunds = getattr(self, "refunds", [])
        self.refunds.append((user_id, telegram_payment_charge_id))
        return True

    async def get_my_star_balance(self) -> dict[str, Any]:
        return {}

    async def get_star_transactions(
        self, offset: int = 0, limit: int = 100
    ) -> list[dict[str, Any]]:
        return []

    async def edit_user_star_subscription(
        self,
        user_id: int,
        telegram_payment_charge_id: str,
        *,
        is_canceled: bool,
    ) -> bool:
        return True


class FakeNotifier(TelegramNotifierInterface):
    def __init__(self, *, fail: bool = False) -> None:
        self.messages: list[tuple[int, str]] = []
        self.fail = fail

    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> int | None:
        if self.fail:
            from adapters.telegram import TelegramNotifyError

            raise TelegramNotifyError("failed", status_code=403)
        self.messages.append((chat_id, text))
        return len(self.messages)


def _message_update(
    update_id: int,
    chat_id: int,
    text: str,
    *,
    username: str | None = "tester",
    first_name: str = "Tester",
    chat_type: str = "private",
) -> dict[str, Any]:
    return {
        "update_id": update_id,
        "message": {
            "message_id": update_id,
            "from": {
                "id": chat_id,
                "username": username,
                "first_name": first_name,
            },
            "chat": {"id": chat_id, "type": chat_type},
            "text": text,
        },
    }


def _callback_update(
    update_id: int,
    chat_id: int,
    data: str,
    *,
    text: str = "🔴 API is down",
    chat_type: str = "private",
) -> dict[str, Any]:
    return {
        "update_id": update_id,
        "callback_query": {
            "id": f"cb-{update_id}",
            "from": {"id": chat_id, "first_name": "Tester"},
            "data": data,
            "message": {
                "message_id": 42,
                "chat": {"id": chat_id, "type": chat_type},
                "text": text,
            },
        },
    }


def _monitor(user_id: uuid.UUID, name: str = "API") -> Monitor:
    return Monitor(
        id=uuid.uuid7(),
        user_id=user_id,
        name=name,
        url="https://1.1.1.1/health",
        method="GET",
        expected_status=200,
        interval_seconds=60,
        timeout_seconds=10,
        is_active=True,
        status=MonitorStatus.down,
        consecutive_failures=2,
        failure_threshold=2,
        last_status_code=500,
        last_latency_ms=120,
        last_error="Expected 200, got 500",
        last_checked_at=datetime.now(UTC),
        next_check_at=datetime.now(UTC),
    )


def _incident(monitor_id: uuid.UUID, title: str = "API is down") -> Incident:
    return Incident(
        id=uuid.uuid7(),
        monitor_id=monitor_id,
        title=title,
        severity=IncidentSeverity.major,
        status=IncidentStatus.investigating,
        source=IncidentSource.probe,
        started_at=datetime.now(UTC),
        resolved_at=None,
    )


async def _link_chat(
    session,
    user_id: uuid.UUID,
    chat_id: int,
    *,
    username: str | None = "tester",
) -> None:
    await TelegramChatRepository(DatabaseManager(session)).replace_for_user(
        user_id=user_id,
        chat_id=chat_id,
        telegram_user_id=chat_id,
        username=username,
        first_name="Tester",
        linked_at=datetime.now(UTC),
    )


async def test_start_plain_links_existing_telegram_user(session):
    manager = DatabaseManager(session)
    user = UserModel(
        telegram_id=910_001,
        username="tester",
        first_name="Tester",
    )
    blocked = UserModel(
        telegram_id=910_002,
        first_name="Blocked",
        is_blocked=True,
    )
    session.add_all([user, blocked])
    await session.flush()
    api = FakeTelegramApi()
    service = build_telegram_bot_service(
        manager, telegram_api=api, public_app_url="https://app.example"
    )

    await service.handle_update(_message_update(1, 910_001, "/start"))
    chat = await TelegramChatRepository(manager).find_by_chat_id(910_001)
    assert chat is not None
    assert chat.user_id == user.id
    assert chat.username == "tester"
    assert "connected to IncidentFlow" in api.sent[-1]["text"]
    assert "/status" in api.sent[-1]["text"]

    await service.handle_update(_message_update(2, 910_001, "/start"))
    assert len(api.sent) == 2

    await service.handle_update(_message_update(3, 919_999, "/start"))
    assert "not connected to IncidentFlow" in api.sent[-1]["text"]
    assert "https://app.example/login" in api.sent[-1]["text"]

    await service.handle_update(_message_update(4, 910_002, "/start"))
    assert "blocked" in api.sent[-1]["text"]
    assert (
        await TelegramChatRepository(manager).find_by_chat_id(910_002)
        is None
    )

    before_group = len(api.sent)
    await service.handle_update(
        _message_update(
            5, 910_001, "/start", chat_type="group"
        )
    )
    assert len(api.sent) == before_group


async def test_start_with_token_links_google_user_once(session):
    manager = DatabaseManager(session)
    user = UserModel(
        telegram_id=None,
        google_sub="google-link-user",
        google_email="link@example.com",
        first_name="Google",
    )
    blocked = UserModel(
        telegram_id=None,
        google_sub="google-blocked-user",
        first_name="Blocked",
        is_blocked=True,
    )
    session.add_all([user, blocked])
    await session.flush()
    token_repo = TelegramLinkTokenRepository(manager)
    now = datetime.now(UTC)
    raw = "valid-link-token-123"
    await token_repo.create(
        TelegramLinkToken(
            id=uuid.uuid7(),
            user_id=user.id,
            token_hash=TokenManager.hash_token(raw),
            expires_at=now + timedelta(minutes=10),
            used_at=None,
            created_at=now,
        )
    )
    api = FakeTelegramApi()
    service = build_telegram_bot_service(
        manager, telegram_api=api, public_app_url="https://app.example"
    )

    await service.handle_update(_message_update(1, 555_001, f"/start {raw}"))
    chat = await TelegramChatRepository(manager).find_by_chat_id(555_001)
    assert chat is not None
    assert chat.user_id == user.id
    assert "connected to IncidentFlow" in api.sent[-1]["text"]
    token_model = await session.scalar(
        select(TelegramLinkTokenModel).where(
            TelegramLinkTokenModel.token_hash == TokenManager.hash_token(raw)
        )
    )
    assert token_model is not None
    assert token_model.used_at is not None

    await service.handle_update(_message_update(2, 555_002, f"/start {raw}"))
    assert "invalid or has expired" in api.sent[-1]["text"]

    await service.handle_update(_message_update(3, 555_003, "/start nope"))
    assert "invalid or has expired" in api.sent[-1]["text"]

    blocked_raw = "blocked-link-token"
    await token_repo.create(
        TelegramLinkToken(
            id=uuid.uuid7(),
            user_id=blocked.id,
            token_hash=TokenManager.hash_token(blocked_raw),
            expires_at=now + timedelta(minutes=10),
            used_at=None,
            created_at=now,
        )
    )
    await service.handle_update(
        _message_update(4, 555_004, f"/start {blocked_raw}")
    )
    assert "blocked" in api.sent[-1]["text"]
    assert (
        await TelegramChatRepository(manager).find_by_chat_id(555_004) is None
    )


async def test_bot_commands_status_monitors_incidents_and_controls(session):
    manager = DatabaseManager(session)
    user = UserModel(telegram_id=920_001, first_name="Commands")
    session.add(user)
    await session.flush()
    await _link_chat(session, user.id, 920_001, username="cmd_user")
    monitor = await MonitorRepository(manager).create(_monitor(user.id))
    incident = await IncidentRepository(manager).create(_incident(monitor.id))
    api = FakeTelegramApi()
    service = build_telegram_bot_service(
        manager, telegram_api=api, public_app_url="https://app.example"
    )

    await service.handle_update(_message_update(1, 920_001, "/status"))
    status_text = api.sent[-1]["text"]
    assert "Monitors: 1" in status_text
    assert "down: 1" in status_text
    assert "Open incidents: 1" in status_text
    assert "https://app.example/console" in status_text

    await service.handle_update(_message_update(2, 920_001, "/monitors"))
    monitors_text = api.sent[-1]["text"]
    assert "API" in monitors_text
    assert f"https://app.example/console/monitors/{monitor.id}" in monitors_text

    await service.handle_update(_message_update(3, 920_001, "/incidents"))
    incidents_text = api.sent[-1]["text"]
    assert "API is down" in incidents_text
    assert f"https://app.example/console/incidents/{incident.id}" in (
        incidents_text
    )

    await service.handle_update(_message_update(4, 920_001, "/stop"))
    chat = await TelegramChatRepository(manager).find_by_chat_id(920_001)
    assert chat is not None and chat.notifications_enabled is False
    assert "paused" in api.sent[-1]["text"].lower()

    await service.handle_update(_message_update(5, 920_001, "/resume"))
    chat = await TelegramChatRepository(manager).find_by_chat_id(920_001)
    assert chat is not None and chat.notifications_enabled is True
    assert "active again" in api.sent[-1]["text"]

    await service.handle_update(_message_update(6, 920_001, "/help"))
    assert "/monitors" in api.sent[-1]["text"]

    await service.handle_update(_message_update(7, 920_001, "hello"))
    assert "/monitors" in api.sent[-1]["text"]

    await service.handle_update(_message_update(8, 920_001, "/unlink"))
    assert (
        await TelegramChatRepository(manager).find_by_chat_id(920_001) is None
    )
    assert "disconnected" in api.sent[-1]["text"]
    unlinked_user = await session.get(UserModel, user.id)
    assert unlinked_user is not None
    assert unlinked_user.telegram_alerts_disabled is True

    await service.handle_update(_message_update(9, 920_001, "/status"))
    assert "not connected" in api.sent[-1]["text"]

    await service.handle_update(_message_update(10, 920_001, "/unlink"))
    assert "not connected" in api.sent[-1]["text"]

    await service.handle_update(_message_update(11, 920_001, "/unknown"))
    assert "/monitors" in api.sent[-1]["text"]

    await service.handle_update(_message_update(12, 920_001, "/start"))
    assert "connected to IncidentFlow" in api.sent[-1]["text"]
    relinked_user = await session.get(UserModel, user.id)
    assert relinked_user is not None
    assert relinked_user.telegram_alerts_disabled is False
    await service.handle_update(_message_update(13, 920_001, "/status"))
    assert "Monitors: 1" in api.sent[-1]["text"]


async def test_reply_keyboard_buttons_trigger_bot_commands(session):
    manager = DatabaseManager(session)
    user = UserModel(telegram_id=921_001, first_name="Buttons")
    session.add(user)
    await session.flush()
    await _link_chat(session, user.id, 921_001, username="buttons")
    monitor = await MonitorRepository(manager).create(_monitor(user.id))
    await IncidentRepository(manager).create(_incident(monitor.id))
    api = FakeTelegramApi()
    service = build_telegram_bot_service(
        manager, telegram_api=api, public_app_url="https://app.example"
    )

    def labels(markup: dict[str, object] | None) -> list[str]:
        assert markup is not None
        rows = markup["keyboard"]
        assert isinstance(rows, list)
        return [
            str(button["text"])
            for row in rows
            for button in row
        ]

    await service.handle_update(_message_update(1, 921_001, "/start"))
    welcome_labels = labels(api.sent[-1]["reply_markup"])
    assert welcome_labels == [
        "Status",
        "Monitors",
        "Incidents",
        "Help",
        "Pause alerts",
    ]
    assert api.sent[-1]["reply_markup"]["resize_keyboard"] is True
    assert api.sent[-1]["reply_markup"]["is_persistent"] is True

    await service.handle_update(_message_update(2, 921_001, "Monitors"))
    assert "Your monitors:" in api.sent[-1]["text"]
    assert "API" in api.sent[-1]["text"]

    await service.handle_update(_message_update(3, 921_001, "Status"))
    assert "IncidentFlow status" in api.sent[-1]["text"]
    assert "Monitors: 1" in api.sent[-1]["text"]

    await service.handle_update(
        _message_update(4, 921_001, "Pause alerts")
    )
    chat = await TelegramChatRepository(manager).find_by_chat_id(921_001)
    assert chat is not None and chat.notifications_enabled is False
    paused_labels = labels(api.sent[-1]["reply_markup"])
    assert "Resume alerts" in paused_labels
    assert "Pause alerts" not in paused_labels

    await service.handle_update(
        _message_update(5, 921_001, "Resume alerts")
    )
    chat = await TelegramChatRepository(manager).find_by_chat_id(921_001)
    assert chat is not None and chat.notifications_enabled is True
    resumed_labels = labels(api.sent[-1]["reply_markup"])
    assert "Pause alerts" in resumed_labels
    assert "Resume alerts" not in resumed_labels

    await service.handle_update(_message_update(6, 921_001, "Help"))
    assert "Use the buttons below" in api.sent[-1]["text"]
    assert labels(api.sent[-1]["reply_markup"]) == welcome_labels

    await service.handle_update(
        _message_update(7, 921_001, "something unknown")
    )
    assert "/status" in api.sent[-1]["text"]

    await service.handle_update(_message_update(8, 999_123, "/help"))
    unlinked_labels = labels(api.sent[-1]["reply_markup"])
    assert unlinked_labels == [
        "Status",
        "Monitors",
        "Incidents",
        "Help",
        "Start",
    ]


async def test_callback_ack_and_resolve_enforce_ownership_and_idempotency(session):
    manager = DatabaseManager(session)
    owner = UserModel(telegram_id=930_001, first_name="Owner")
    stranger = UserModel(telegram_id=930_002, first_name="Stranger")
    blocked = UserModel(
        telegram_id=930_003, first_name="Blocked", is_blocked=True
    )
    session.add_all([owner, stranger, blocked])
    await session.flush()
    await _link_chat(session, owner.id, 930_001, username="owner")
    await _link_chat(session, stranger.id, 930_002, username="stranger")
    await _link_chat(session, blocked.id, 930_003, username="blocked")
    monitor = await MonitorRepository(manager).create(_monitor(owner.id))
    incident = await IncidentRepository(manager).create(_incident(monitor.id))
    api = FakeTelegramApi()
    service = build_telegram_bot_service(
        manager, telegram_api=api, public_app_url="https://app.example"
    )

    await service.handle_update(
        _callback_update(
            1, 930_002, f"incident:ack:{incident.id}", text="API is down"
        )
    )
    assert api.answers[-1]["text"] == "You don't have access to this incident."
    assert api.edited == []
    assert (
        await IncidentRepository(manager).find_by_id(incident.id)
    ).acknowledged_at is None

    await service.handle_update(
        _callback_update(
            2, 930_001, f"incident:ack:{incident.id}", text="API is down"
        )
    )
    updated = await IncidentRepository(manager).find_by_id(incident.id)
    assert updated is not None and updated.acknowledged_at is not None
    assert updated.status == IncidentStatus.investigating
    updates = await IncidentRepository(manager).list_updates(incident.id)
    assert len(updates) == 1
    assert updates[0].message == "Acknowledged via Telegram."
    assert updates[0].author_id == owner.id
    assert api.answers[-1]["text"] == "Incident acknowledged."
    edited = api.edited[-1]
    assert edited["text"].endswith("Acknowledged.")
    assert edited["reply_markup"] is not None
    rows = edited["reply_markup"]["inline_keyboard"]
    assert [button.get("text") for button in rows[0]] == ["Resolve"]

    await service.handle_update(
        _callback_update(
            3,
            930_001,
            f"incident:ack:{incident.id}",
            text="API is down\n\nAcknowledged.",
        )
    )
    assert api.answers[-1]["text"] == "Already acknowledged."
    assert len(api.edited) == 1
    assert (
        len(await IncidentRepository(manager).list_updates(incident.id)) == 1
    )

    await service.handle_update(
        _callback_update(
            4, 930_001, f"incident:resolve:{incident.id}", text="API is down"
        )
    )
    resolved = await IncidentRepository(manager).find_by_id(incident.id)
    assert resolved is not None
    assert resolved.status == IncidentStatus.resolved
    assert resolved.resolved_at is not None
    updates = await IncidentRepository(manager).list_updates(incident.id)
    assert len(updates) == 2
    assert updates[-1].message == "Resolved via Telegram."
    assert updates[-1].status == IncidentStatus.resolved
    assert api.answers[-1]["text"] == "Incident resolved."
    resolved_edit = api.edited[-1]
    rows = resolved_edit["reply_markup"]["inline_keyboard"]
    assert "callback_data" not in rows[0][0]
    assert rows[0][0]["url"].endswith(f"/console/incidents/{incident.id}")

    await service.handle_update(
        _callback_update(
            5, 930_001, f"incident:resolve:{incident.id}", text="Resolved"
        )
    )
    assert api.answers[-1]["text"] == "Incident is already resolved."
    assert len(api.edited) == 2
    assert (
        len(await IncidentRepository(manager).list_updates(incident.id)) == 2
    )

    await service.handle_update(
        _callback_update(
            6, 930_001, f"incident:ack:{incident.id}", text="Resolved"
        )
    )
    assert api.answers[-1]["text"] == "Incident is already resolved."

    await service.handle_update(
        _callback_update(7, 999_999, f"incident:ack:{incident.id}")
    )
    assert api.answers[-1]["text"] == "This chat is not connected to IncidentFlow."

    await service.handle_update(
        _callback_update(8, 930_001, "incident:unknown:abc")
    )
    assert api.answers[-1]["text"] == "Unsupported action."

    await service.handle_update(
        _callback_update(9, 930_001, "not-valid")
    )
    assert api.answers[-1]["text"] == "Unsupported action."

    await service.handle_update(
        _callback_update(10, 930_001, f"incident:ack:{incident.id}")
    )
    assert api.answers[-1]["text"] == "Incident is already resolved."

    await service.handle_update(
        _callback_update(11, 930_003, f"incident:ack:{incident.id}")
    )
    assert api.answers[-1]["text"] == "Account unavailable."

    await service.handle_update(
        _callback_update(
            12,
            930_001,
            f"incident:resolve:{incident.id}",
            chat_type="group",
        )
    )
    assert "private chat" in api.answers[-1]["text"]

    chat_row = await session.scalar(
        select(TelegramChatModel).where(
            TelegramChatModel.chat_id == 930_001
        )
    )
    assert chat_row is not None


async def test_telegram_link_service_issues_tokens_and_sends_test_message(
    session,
):
    manager = DatabaseManager(session)
    user = UserModel(telegram_id=940_001, first_name="Link")
    session.add(user)
    await session.flush()
    notifier = FakeNotifier()
    service = build_telegram_link_service(manager, notifier=notifier)

    with pytest.raises(TelegramChatNotFoundError):
        await service.send_test_message(user.id)
    with pytest.raises(TelegramChatNotFoundError):
        await service.set_notifications(user.id, False)
    with pytest.raises(TelegramChatNotFoundError):
        await service.unlink(user.id)

    raw_token, token = await service.create_link_token(user.id)
    assert len(raw_token) >= 32
    assert token.token_hash == TokenManager.hash_token(raw_token)
    assert token.expires_at > datetime.now(UTC)

    await _link_chat(session, user.id, 940_001, username="link_user")
    chat = await service.get_chat(user.id)
    assert chat is not None and chat.username == "link_user"
    await service.send_test_message(user.id)
    assert notifier.messages[0][0] == 940_001
    updated = await service.set_notifications(user.id, False)
    assert updated.notifications_enabled is False
    await service.unlink(user.id)
    assert await service.get_chat(user.id) is None
