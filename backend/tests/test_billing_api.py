from __future__ import annotations

from typing import Any

import pytest
from sqlalchemy import select

from adapters.api.dependencies import get_billing_service
from adapters.api.main import app
from adapters.database.database_manager import DatabaseManager
from adapters.database.models import BillingPaymentModel, UserModel
from adapters.wiring import build_billing_service
from ports.services import TelegramBotApiInterface
from tests.helpers import csrf_headers, login_admin, login_user


class FakeStarsApi(TelegramBotApiInterface):
    def __init__(self) -> None:
        self.invoices: list[dict[str, Any]] = []
        self.refunds: list[tuple[int, str]] = []

    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> int | None:
        return None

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
        return None

    async def refund_star_payment(
        self, user_id: int, telegram_payment_charge_id: str
    ) -> bool:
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
async def fake_stars_api(session):
    api = FakeStarsApi()

    async def override_get_billing_service():
        return build_billing_service(
            DatabaseManager(session), telegram_api=api
        )

    app.dependency_overrides[get_billing_service] = override_get_billing_service
    return api


async def test_billing_plans_and_me_require_expected_auth(client):
    plans = await client.get("/billing/plans")
    assert plans.status_code == 200
    assert plans.headers["cache-control"].startswith("public")
    body = plans.json()
    assert [plan["id"] for plan in body] == ["starter", "pro", "team"]
    pro = next(plan for plan in body if plan["id"] == "pro")
    assert pro["stars_price"] == 190
    assert pro["duration_days"] == 30
    assert pro["limits"] == {"max_monitors": 25, "max_status_pages": 5}

    me = await client.get("/billing/me")
    assert me.status_code == 401
    assert me.headers["cache-control"] == "no-store"


async def test_billing_checkout_creates_stars_invoice(
    client, session, fake_stars_api
):
    await login_user(client, telegram_id=960_101, username="billing_user")

    me = await client.get("/billing/me")
    assert me.status_code == 200
    assert me.json() == {
        "plan": "starter",
        "status": "active",
        "expires_at": None,
        "auto_renew": False,
        "telegram_ready": True,
        "limits": {"max_monitors": 5, "max_status_pages": 1},
    }

    checkout = await client.post(
        "/billing/checkout",
        json={"plan_id": "pro"},
        headers=csrf_headers(client),
    )
    assert checkout.status_code == 201, checkout.text
    checkout_body = checkout.json()
    assert checkout_body["amount_stars"] == 190
    assert checkout_body["currency"] == "XTR"
    assert checkout_body["invoice_url"].startswith("https://t.me/invoice/")

    assert len(fake_stars_api.invoices) == 1
    invoice = fake_stars_api.invoices[0]
    assert invoice["currency"] == "XTR"
    assert invoice["provider_token"] == ""
    assert invoice["prices"] == [
        {"label": "Pro plan — 30 days", "amount": 190}
    ]
    assert len(invoice["payload"]) <= 128

    stored = await session.scalar(
        select(BillingPaymentModel).where(
            BillingPaymentModel.invoice_payload == invoice["payload"]
        )
    )
    assert stored is not None
    assert stored.status == "pending"
    assert stored.plan == "pro"
    assert stored.amount_stars == 190

    starter_checkout = await client.post(
        "/billing/checkout",
        json={"plan_id": "starter"},
        headers=csrf_headers(client),
    )
    assert starter_checkout.status_code == 422

    recurring = await client.post(
        "/billing/checkout",
        json={"plan_id": "pro", "auto_renew": True},
        headers=csrf_headers(client),
    )
    assert recurring.status_code == 422


async def test_google_only_user_must_connect_telegram_before_checkout(
    client, session, fake_stars_api
):
    profile = await login_user(
        client, telegram_id=960_201, username="google_billing"
    )
    user = await session.get(UserModel, profile["id"])
    assert user is not None
    user.telegram_id = None
    user.google_sub = "google-billing-user"
    user.google_email = "google-billing@example.com"
    await session.flush()

    me = await client.get("/billing/me")
    assert me.status_code == 200
    assert me.json()["telegram_ready"] is False

    checkout = await client.post(
        "/billing/checkout",
        json={"plan_id": "pro"},
        headers=csrf_headers(client),
    )
    assert checkout.status_code == 409
    assert "Connect Telegram" in checkout.json()["detail"]
    assert fake_stars_api.invoices == []


async def test_admin_can_refund_paid_stars_payment(
    client, session, fake_stars_api
):
    user = UserModel(telegram_id=960_401, first_name="Refund API")
    session.add(user)
    await session.flush()
    service = build_billing_service(
        DatabaseManager(session), telegram_api=fake_stars_api
    )
    checkout = await service.create_checkout(user.id, "pro")
    await service.complete_successful_payment(
        {
            "currency": "XTR",
            "total_amount": 190,
            "invoice_payload": checkout.payment.invoice_payload,
            "telegram_payment_charge_id": "charge-api-refund",
            "provider_payment_charge_id": "provider-api-refund",
        },
        telegram_user_id=960_401,
    )
    await session.commit()
    assert (
        await client.post(
            "/admin/billing/refund",
            json={
                "payment_id": str(checkout.payment.id),
                "reason": "Customer request",
            },
        )
    ).status_code == 401

    admin_login = await login_admin(client)
    assert admin_login.status_code == 204, admin_login.text
    refunded = await client.post(
        "/admin/billing/refund",
        json={
            "payment_id": str(checkout.payment.id),
            "reason": "Customer request",
        },
        headers=csrf_headers(client),
    )
    assert refunded.status_code == 200, refunded.text
    assert "refunded" in refunded.json()["message"]
    assert fake_stars_api.refunds == [(960_401, "charge-api-refund")]


async def test_free_plan_limits_monitors_and_status_pages(client):
    await login_user(client, telegram_id=960_301, username="limits_user")

    for index in range(5):
        created = await client.post(
            "/monitors",
            json={
                "name": f"Monitor {index}",
                "url": f"https://1.1.1.1/health/{index}",
            },
            headers=csrf_headers(client),
        )
        assert created.status_code == 201, created.text

    sixth = await client.post(
        "/monitors",
        json={"name": "Monitor 6", "url": "https://1.1.1.1/health/6"},
        headers=csrf_headers(client),
    )
    assert sixth.status_code == 403
    assert sixth.json()["code"] == "plan_limit_reached"
    assert "Starter plan (5)" in sixth.json()["detail"]

    first_page = await client.post(
        "/status-pages",
        json={"title": "First", "slug": "first-page"},
        headers=csrf_headers(client),
    )
    assert first_page.status_code == 201, first_page.text

    second_page = await client.post(
        "/status-pages",
        json={"title": "Second", "slug": "second-page"},
        headers=csrf_headers(client),
    )
    assert second_page.status_code == 403
    assert second_page.json()["code"] == "plan_limit_reached"
    assert "status page limit" in second_page.json()["detail"].lower()
