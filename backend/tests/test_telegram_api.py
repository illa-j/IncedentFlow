from __future__ import annotations

from typing import Any

import pytest
from sqlalchemy import select

from adapters.api.dependencies import get_telegram_link_service
from adapters.api.main import app
from adapters.database.database_manager import DatabaseManager
from adapters.database.models import TelegramLinkTokenModel
from adapters.telegram import TelegramNotifyError
from adapters.wiring import (
    build_telegram_bot_service,
    build_telegram_link_service,
)
from domain.security import TokenManager
from ports.services import TelegramBotApiInterface, TelegramNotifierInterface
from tests.helpers import csrf_headers, login_user


class FakeNotifier(TelegramNotifierInterface):
    def __init__(self) -> None:
        self.messages: list[tuple[int, str]] = []
        self.fail = False

    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> int | None:
        if self.fail:
            raise TelegramNotifyError("blocked", status_code=403)
        self.messages.append((chat_id, text))
        return len(self.messages)


class FakeTelegramApi(TelegramBotApiInterface):
    def __init__(self) -> None:
        self.sent: list[dict[str, Any]] = []

    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> int | None:
        self.sent.append({"chat_id": chat_id, "text": text})
        return len(self.sent)

    async def edit_message_text(
        self,
        chat_id: int,
        message_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> None:
        return None

    async def answer_callback_query(
        self,
        callback_query_id: str,
        *,
        text: str | None = None,
        show_alert: bool = False,
    ) -> None:
        return None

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


@pytest.fixture
async def fake_notifier(session):
    notifier = FakeNotifier()

    async def override_get_telegram_link_service():
        return build_telegram_link_service(
            DatabaseManager(session), notifier=notifier
        )

    app.dependency_overrides[get_telegram_link_service] = (
        override_get_telegram_link_service
    )
    return notifier


async def test_telegram_endpoints_require_authentication(client):
    response = await client.get("/telegram/status")
    assert response.status_code == 401
    assert response.headers["cache-control"] == "no-store"


async def test_telegram_link_flow_and_test_message(
    client, session, fake_notifier
):
    profile = await login_user(
        client, telegram_id=950_001, username="api_tester"
    )
    assert profile["has_telegram"] is True

    status = await client.get("/telegram/status")
    assert status.status_code == 200
    assert status.headers["cache-control"] == "no-store"
    assert status.json() == {
        "linked": False,
        "notifications_enabled": False,
        "telegram_username": None,
        "linked_at": None,
        "bot_username": "incidentflow_test_bot",
    }

    missing = await client.post("/telegram/link-token")
    assert missing.status_code == 403

    created = await client.post(
        "/telegram/link-token", headers=csrf_headers(client)
    )
    assert created.status_code == 201, created.text
    token_body = created.json()
    prefix = "https://t.me/incidentflow_test_bot?start="
    assert token_body["deep_link"].startswith(prefix)
    raw_token = token_body["deep_link"].removeprefix(prefix)
    assert token_body["expires_at"]
    stored = await session.scalar(
        select(TelegramLinkTokenModel).where(
            TelegramLinkTokenModel.token_hash
            == TokenManager.hash_token(raw_token)
        )
    )
    assert stored is not None
    assert str(stored.user_id) == profile["id"]
    assert stored.used_at is None

    assert (await client.post("/telegram/test")).status_code == 403
    assert (
        await client.patch(
            "/telegram/notifications",
            json={"enabled": True},
            headers=csrf_headers(client),
        )
    ).status_code == 404
    assert (
        await client.post(
            "/telegram/test", headers=csrf_headers(client)
        )
    ).status_code == 404
    assert (
        await client.delete(
            "/telegram/link", headers=csrf_headers(client)
        )
    ).status_code == 404

    bot_api = FakeTelegramApi()
    bot_service = build_telegram_bot_service(
        DatabaseManager(session),
        telegram_api=bot_api,
        public_app_url="https://app.example",
    )
    await bot_service.handle_update(
        {
            "update_id": 1,
            "message": {
                "message_id": 1,
                "from": {
                    "id": 950_001,
                    "username": "api_tester",
                    "first_name": "API",
                },
                "chat": {"id": 950_001, "type": "private"},
                "text": f"/start {raw_token}",
            },
        }
    )
    assert bot_api.sent[-1]["chat_id"] == 950_001
    assert "connected to IncidentFlow" in bot_api.sent[-1]["text"]

    linked = await client.get("/telegram/status")
    assert linked.status_code == 200
    linked_body = linked.json()
    assert linked_body["linked"] is True
    assert linked_body["notifications_enabled"] is True
    assert linked_body["telegram_username"] == "api_tester"
    assert linked_body["linked_at"] is not None

    paused = await client.patch(
        "/telegram/notifications",
        json={"enabled": False},
        headers=csrf_headers(client),
    )
    assert paused.status_code == 200, paused.text
    assert paused.json()["notifications_enabled"] is False
    assert paused.json()["linked"] is True

    sent = await client.post(
        "/telegram/test", headers=csrf_headers(client)
    )
    assert sent.status_code == 204, sent.text
    assert len(fake_notifier.messages) == 1
    assert fake_notifier.messages[0][0] == 950_001
    assert "test alert" in fake_notifier.messages[0][1]

    fake_notifier.fail = True
    failed = await client.post(
        "/telegram/test", headers=csrf_headers(client)
    )
    assert failed.status_code == 502
    assert "Telegram rejected" in failed.json()["detail"]

    unlinked = await client.delete(
        "/telegram/link", headers=csrf_headers(client)
    )
    assert unlinked.status_code == 204, unlinked.text
    assert (await client.get("/telegram/status")).json()["linked"] is False
    assert (
        await client.post(
            "/telegram/test", headers=csrf_headers(client)
        )
    ).status_code == 404


async def test_link_token_returns_503_when_bot_is_not_configured(
    client, fake_notifier, monkeypatch
):
    from adapters.settings import settings

    await login_user(client, telegram_id=950_002, username="bot_off")
    monkeypatch.setattr(settings.TELEGRAM_SETTINGS, "BOT_USERNAME", "")
    response = await client.post(
        "/telegram/link-token", headers=csrf_headers(client)
    )
    assert response.status_code == 503
    assert response.json()["detail"] == "Telegram bot is not configured"
