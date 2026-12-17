from __future__ import annotations

import uuid
from datetime import UTC, datetime

import pytest

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import UserModel
from adapters.database.repositories import (
    IncidentRepository,
    MonitorRepository,
    NotificationDeliveryRepository,
    TelegramChatRepository,
    UserRepository,
)
from adapters.telegram import TelegramNotifyError
from adapters.wiring import (
    build_notification_service,
    build_telegram_link_service,
)
from domain.entities.incident import Incident, IncidentUpdate
from domain.entities.monitor import Monitor
from domain.enums import (
    AuthorType,
    IncidentSeverity,
    IncidentSource,
    IncidentStatus,
    MonitorStatus,
)
from ports.services import TelegramNotifierInterface


class FakeNotifier(TelegramNotifierInterface):
    def __init__(self, *, fail: bool = False) -> None:
        self.messages: list[tuple[int, str]] = []
        self.markups: list[dict[str, object] | None] = []
        self.fail = fail

    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> int | None:
        if self.fail:
            raise TelegramNotifyError("Telegram is down", status_code=503)
        self.messages.append((chat_id, text))
        self.markups.append(reply_markup)
        return len(self.messages)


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


def _incident(monitor_id: uuid.UUID) -> Incident:
    return Incident(
        id=uuid.uuid7(),
        monitor_id=monitor_id,
        title="API is down",
        severity=IncidentSeverity.major,
        status=IncidentStatus.investigating,
        source=IncidentSource.probe,
        started_at=datetime.now(UTC),
        resolved_at=None,
    )


async def test_notification_sends_once_and_handles_events(session):
    user = UserModel(telegram_id=934_001, first_name="Notify")
    session.add(user)
    await session.flush()
    manager = DatabaseManager(session)
    monitor_repo = MonitorRepository(manager)
    incident_repo = IncidentRepository(manager)
    delivery_repo = NotificationDeliveryRepository(manager)
    monitor = await monitor_repo.create(_monitor(user.id))
    incident = await incident_repo.create(_incident(monitor.id))
    notifier = FakeNotifier()

    service = build_notification_service(
        manager, notifier=notifier, public_app_url="https://app.example"
    )

    assert await service.send_incident_alert(incident.id, "opened") == "sent"
    assert len(notifier.messages) == 1
    chat_id, text = notifier.messages[0]
    assert chat_id == 934_001
    assert "API is down" in text
    assert monitor.url in text
    opened_markup = notifier.markups[0]
    assert opened_markup is not None
    rows = opened_markup["inline_keyboard"]
    assert isinstance(rows, list)
    actions = rows[0]
    assert isinstance(actions, list)
    assert [button["callback_data"] for button in actions] == [
        f"incident:ack:{incident.id}",
        f"incident:resolve:{incident.id}",
    ]
    assert rows[1][0]["url"].endswith(f"/console/incidents/{incident.id}")
    assert await delivery_repo.exists(f"incident:{incident.id}:opened")

    assert (
        await service.send_incident_alert(incident.id, "opened") == "duplicate"
    )
    assert len(notifier.messages) == 1

    await incident_repo.update_incident(
        incident.id,
        status=IncidentStatus.resolved,
        resolved_at=datetime.now(UTC),
    )
    assert await service.send_incident_alert(incident.id, "resolved") == "sent"
    assert "recovered" in notifier.messages[-1][1]
    resolved_markup = notifier.markups[-1]
    assert resolved_markup is not None
    resolved_rows = resolved_markup["inline_keyboard"]
    assert isinstance(resolved_rows, list)
    assert "callback_data" not in resolved_rows[0][0]
    assert resolved_rows[0][0]["url"].endswith(
        f"/console/incidents/{incident.id}"
    )

    update = await incident_repo.add_update(
        IncidentUpdate(
            id=uuid.uuid7(),
            incident_id=incident.id,
            status=IncidentStatus.monitoring,
            message="Replaced unhealthy instance.",
            author_type=AuthorType.user,
            author_id=user.id,
            created_at=datetime.now(UTC),
        )
    )
    assert (
        await service.send_incident_alert(
            incident.id, "manual_update", update_id=update.id
        )
        == "sent"
    )
    assert "Replaced unhealthy instance." in notifier.messages[-1][1]
    assert (
        await service.send_incident_alert(
            incident.id, "manual_update", update_id=update.id
        )
        == "duplicate"
    )


async def test_notification_skips_missing_telegram_and_records_no_failure(session):
    user = UserModel(
        telegram_id=None,
        google_sub="google-no-telegram",
        first_name="No Telegram",
    )
    session.add(user)
    await session.flush()
    manager = DatabaseManager(session)
    monitor = await MonitorRepository(manager).create(_monitor(user.id))
    incident = await IncidentRepository(manager).create(_incident(monitor.id))
    notifier = FakeNotifier()
    service = build_notification_service(manager, notifier=notifier)

    result = await service.send_incident_alert(incident.id, "opened")
    assert result == "skipped_no_telegram"
    assert notifier.messages == []

    blocked_user = UserModel(
        telegram_id=934_002, first_name="Blocked", is_blocked=True
    )
    session.add(blocked_user)
    await session.flush()
    blocked_monitor = await MonitorRepository(manager).create(
        _monitor(blocked_user.id, name="Blocked API")
    )
    blocked_incident = await IncidentRepository(manager).create(
        _incident(blocked_monitor.id)
    )
    result = await service.send_incident_alert(blocked_incident.id, "opened")
    assert result == "skipped_blocked"
    assert notifier.messages == []


async def test_notification_error_is_propagated_without_delivery_row(session):
    user = UserModel(telegram_id=934_003, first_name="Notify")
    session.add(user)
    await session.flush()
    manager = DatabaseManager(session)
    monitor = await MonitorRepository(manager).create(_monitor(user.id))
    incident = await IncidentRepository(manager).create(_incident(monitor.id))
    failing = FakeNotifier(fail=True)
    service = build_notification_service(manager, notifier=failing)

    with pytest.raises(TelegramNotifyError):
        await service.send_incident_alert(incident.id, "opened")
    assert (
        await NotificationDeliveryRepository(manager).exists(
            f"incident:{incident.id}:opened"
        )
        is False
    )

    working = FakeNotifier()
    service = build_notification_service(manager, notifier=working)
    assert await service.send_incident_alert(incident.id, "opened") == "sent"


async def test_notification_uses_linked_chat_and_respects_pause(session):
    user = UserModel(
        telegram_id=None,
        google_sub="google-linked-chat",
        first_name="Linked",
    )
    session.add(user)
    await session.flush()
    manager = DatabaseManager(session)
    chat_repo = TelegramChatRepository(manager)
    await chat_repo.replace_for_user(
        user_id=user.id,
        chat_id=777_100,
        telegram_user_id=777_100,
        username="linked_user",
        first_name="Linked",
        linked_at=datetime.now(UTC),
    )
    monitor_repo = MonitorRepository(manager)
    incident_repo = IncidentRepository(manager)
    monitor = await monitor_repo.create(_monitor(user.id, name="Linked API"))
    incident = await incident_repo.create(_incident(monitor.id))
    notifier = FakeNotifier()
    service = build_notification_service(
        manager, notifier=notifier, public_app_url="https://app.example"
    )

    assert await service.send_incident_alert(incident.id, "opened") == "sent"
    assert notifier.messages[0][0] == 777_100
    assert "https://app.example/console/incidents/" in str(
        notifier.markups[0]
    )

    await chat_repo.set_notifications_by_user_id(user.id, False)
    second_monitor = await monitor_repo.create(
        _monitor(user.id, name="Paused API")
    )
    second_incident = await incident_repo.create(_incident(second_monitor.id))
    assert (
        await service.send_incident_alert(second_incident.id, "opened")
        == "skipped_notifications_disabled"
    )
    assert len(notifier.messages) == 1
    assert (
        await NotificationDeliveryRepository(manager).exists(
            f"incident:{second_incident.id}:opened"
        )
        is False
    )

    await chat_repo.set_notifications_by_user_id(user.id, True)
    assert (
        await service.send_incident_alert(second_incident.id, "opened")
        == "sent"
    )
    assert notifier.messages[-1][0] == 777_100


async def test_local_public_app_url_omits_invalid_telegram_url_buttons(session):
    user = UserModel(telegram_id=934_050, first_name="Local")
    session.add(user)
    await session.flush()
    manager = DatabaseManager(session)
    monitor = await MonitorRepository(manager).create(_monitor(user.id))
    incident = await IncidentRepository(manager).create(_incident(monitor.id))
    notifier = FakeNotifier()
    service = build_notification_service(
        manager,
        notifier=notifier,
        public_app_url="http://localhost:8081",
    )

    assert await service.send_incident_alert(incident.id, "opened") == "sent"
    opened_markup = notifier.markups[0]
    assert opened_markup is not None
    rows = opened_markup["inline_keyboard"]
    assert isinstance(rows, list)
    assert len(rows) == 1
    assert [button.get("text") for button in rows[0]] == [
        "Acknowledge",
        "Resolve",
    ]
    assert all("url" not in button for button in rows[0])

    await IncidentRepository(manager).update_incident(
        incident.id,
        status=IncidentStatus.resolved,
        resolved_at=datetime.now(UTC),
    )
    assert await service.send_incident_alert(incident.id, "resolved") == "sent"
    assert notifier.markups[-1] is None


async def test_unlinked_chat_does_not_fall_back_to_legacy_telegram_id(session):
    user = UserModel(telegram_id=934_100, first_name="Unlinked")
    session.add(user)
    await session.flush()
    manager = DatabaseManager(session)
    chat_repo = TelegramChatRepository(manager)
    await chat_repo.replace_for_user(
        user_id=user.id,
        chat_id=934_100,
        telegram_user_id=934_100,
        username="unlinked",
        first_name="Unlinked",
        linked_at=datetime.now(UTC),
    )
    monitor_repo = MonitorRepository(manager)
    incident_repo = IncidentRepository(manager)
    monitor = await monitor_repo.create(_monitor(user.id, name="Unlinked API"))
    incident = await incident_repo.create(_incident(monitor.id))
    notifier = FakeNotifier()
    notification_service = build_notification_service(
        manager, notifier=notifier
    )
    link_service = build_telegram_link_service(manager, notifier=notifier)

    await link_service.unlink(user.id)
    assert (
        await notification_service.send_incident_alert(incident.id, "opened")
        == "skipped_notifications_disabled"
    )
    assert notifier.messages == []
    assert (
        await NotificationDeliveryRepository(manager).exists(
            f"incident:{incident.id}:opened"
        )
        is False
    )

    await chat_repo.replace_for_user(
        user_id=user.id,
        chat_id=934_100,
        telegram_user_id=934_100,
        username="unlinked",
        first_name="Unlinked",
        linked_at=datetime.now(UTC),
    )
    await UserRepository(manager).update_by_id(
        user.id, telegram_alerts_disabled=False
    )
    assert (
        await notification_service.send_incident_alert(incident.id, "opened")
        == "sent"
    )
    assert notifier.messages[0][0] == 934_100
