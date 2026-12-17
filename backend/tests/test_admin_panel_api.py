from __future__ import annotations

from typing import Any

import pytest

from adapters.api.dependencies import get_billing_service
from adapters.api.main import app
from adapters.database.database_manager import DatabaseManager
from adapters.database.models import UserModel
from adapters.wiring import build_billing_service
from tests.helpers import csrf_headers, login_admin, login_user

PUBLIC_URL = "https://1.1.1.1/health"


class FakeStarsApi:
    def __init__(self) -> None:
        self.invoices: list[dict[str, Any]] = []
        self.refunds: list[tuple[int, str]] = []

    async def send_message(self, *args, **kwargs) -> int | None:
        return None

    async def edit_message_text(self, *args, **kwargs) -> None:
        return None

    async def answer_callback_query(self, *args, **kwargs) -> None:
        return None

    async def get_updates(self, *args, **kwargs) -> list[dict[str, Any]]:
        return []

    async def delete_webhook(self, *args, **kwargs) -> bool:
        return True

    async def get_webhook_info(self, *args, **kwargs) -> dict[str, Any]:
        return {}

    async def set_my_commands(self, *args, **kwargs) -> bool:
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
        self.invoices.append({"title": title, "currency": currency})
        return f"https://t.me/invoice/{len(self.invoices)}"

    async def answer_pre_checkout_query(self, *args, **kwargs) -> None:
        return None

    async def refund_star_payment(
        self, user_id: int, telegram_payment_charge_id: str
    ) -> bool:
        self.refunds.append((user_id, telegram_payment_charge_id))
        return True

    async def get_my_star_balance(self) -> dict[str, Any]:
        return {}

    async def get_star_transactions(self, *args, **kwargs) -> list[dict[str, Any]]:
        return []

    async def edit_user_star_subscription(self, *args, **kwargs) -> bool:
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


async def test_admin_panel_overview_users_payments_audit_catalog_and_system(
    client, second_client, session, fake_stars_api
):
    admin_login = await login_admin(client)
    assert admin_login.status_code == 204

    overview = await client.get("/admin/overview")
    assert overview.status_code == 200, overview.text
    overview_body = overview.json()
    assert overview_body["users_total"] == 0
    assert overview_body["monitors_total"] == 0
    assert overview_body["active_pro_subscriptions"] == 0

    system = await client.get("/admin/system")
    assert system.status_code == 200, system.text
    assert system.json()["database_ok"] is True
    assert system.json()["redis_enabled"] is False

    created_user = await client.post(
        "/admin/users/",
        json={
            "telegram_id": 988_001,
            "first_name": "Managed",
            "username": "managed_user",
        },
        headers=csrf_headers(client),
    )
    assert created_user.status_code == 201, created_user.text
    user_body = created_user.json()
    user_id = user_body["id"]
    assert user_body["plan"] == "starter"
    assert user_body["subscription_status"] == "active"
    assert user_body["monitors_count"] == 0

    audit = await client.get("/admin/audit")
    assert audit.status_code == 200, audit.text
    assert any(
        item["action"] == "user.created" and item["target_id"] == user_id
        for item in audit.json()["items"]
    )

    # Create a paid Pro purchase for the managed user and verify admin views.
    user_model = await session.get(UserModel, user_id)
    assert user_model is not None
    billing = build_billing_service(
        DatabaseManager(session), telegram_api=fake_stars_api
    )
    checkout = await billing.create_checkout(user_model.id, "pro")
    await billing.complete_successful_payment(
        {
            "currency": "XTR",
            "total_amount": 190,
            "invoice_payload": checkout.payment.invoice_payload,
            "telegram_payment_charge_id": "charge-admin-panel",
            "provider_payment_charge_id": "provider-admin-panel",
        },
        telegram_user_id=988_001,
    )
    await session.commit()

    user_detail = await client.get(f"/admin/users/{user_id}")
    assert user_detail.status_code == 200, user_detail.text
    assert user_detail.json()["plan"] == "pro"
    assert user_detail.json()["plan_expires_at"] is not None

    payments = await client.get("/admin/payments")
    assert payments.status_code == 200, payments.text
    assert payments.json()["total"] == 1
    payment_item = payments.json()["items"][0]
    assert payment_item["plan"] == "pro"
    assert payment_item["amount_stars"] == 190
    assert payment_item["username"] == "managed_user"
    assert payment_item["status"] == "paid"

    payment_detail = await client.get(f"/admin/payments/{payment_item['id']}")
    assert payment_detail.status_code == 200
    assert payment_detail.json()["id"] == payment_item["id"]

    user_payments = await client.get(f"/admin/users/{user_id}/payments")
    assert user_payments.status_code == 200
    assert user_payments.json()["total"] == 1

    overview_after = await client.get("/admin/overview")
    assert overview_after.json()["active_pro_subscriptions"] == 1
    assert overview_after.json()["stars_paid_30d"] == 190
    assert overview_after.json()["payments_paid_30d"] == 1

    refund = await client.post(
        "/admin/billing/refund",
        json={"payment_id": payment_item["id"], "reason": "Test refund"},
        headers=csrf_headers(client),
    )
    assert refund.status_code == 200, refund.text
    assert fake_stars_api.refunds == [(988_001, "charge-admin-panel")]
    refunded_detail = await client.get(f"/admin/payments/{payment_item['id']}")
    assert refunded_detail.json()["status"] == "refunded"
    audit_after_refund = await client.get(
        "/admin/audit", params={"action": "payment.refunded"}
    )
    assert audit_after_refund.json()["total"] == 1
    assert audit_after_refund.json()["items"][0]["payload"]["reason"] == "Test refund"

    # Catalog endpoints reflect regular user data.
    await login_user(
        second_client, telegram_id=988_002, username="catalog_user"
    )
    monitor = await second_client.post(
        "/monitors",
        json={"name": "Catalog API", "url": PUBLIC_URL},
        headers=csrf_headers(second_client),
    )
    assert monitor.status_code == 201, monitor.text
    monitor_id = monitor.json()["id"]
    incident = await second_client.post(
        f"/monitors/{monitor_id}/incidents",
        json={"title": "Catalog incident", "message": "Looking into it"},
        headers=csrf_headers(second_client),
    )
    assert incident.status_code == 201, incident.text
    page = await second_client.post(
        "/status-pages",
        json={"title": "Catalog page", "slug": "catalog-page"},
        headers=csrf_headers(second_client),
    )
    assert page.status_code == 201, page.text

    monitors = await client.get("/admin/monitors")
    assert monitors.status_code == 200, monitors.text
    assert monitors.json()["total"] == 1
    assert monitors.json()["items"][0]["name"] == "Catalog API"
    assert monitors.json()["items"][0]["owner"]["username"] == "catalog_user"

    incidents = await client.get("/admin/incidents")
    assert incidents.status_code == 200, incidents.text
    assert incidents.json()["total"] == 1
    assert incidents.json()["items"][0]["title"] == "Catalog incident"

    pages = await client.get("/admin/status-pages")
    assert pages.status_code == 200, pages.text
    assert pages.json()["total"] == 1
    assert pages.json()["items"][0]["monitor_count"] == 0


async def test_non_owner_admin_cannot_run_owner_actions(client, second_client):
    assert (await login_admin(client)).status_code == 204
    created = await client.post(
        "/admin/",
        json={"username": "operator", "password": "OperatorPass1"},
        headers=csrf_headers(client),
    )
    assert created.status_code == 201, created.text

    user = await client.post(
        "/admin/users/",
        json={"telegram_id": 988_101, "first_name": "Target"},
        headers=csrf_headers(client),
    )
    assert user.status_code == 201, user.text
    user_id = user.json()["id"]

    assert (
        await login_admin(
            second_client,
            username="operator",
            password="OperatorPass1",
        )
    ).status_code == 204

    blocked = await second_client.patch(
        f"/admin/users/{user_id}",
        json={"is_blocked": True},
        headers=csrf_headers(second_client),
    )
    assert blocked.status_code == 403

    deleted = await second_client.delete(
        f"/admin/users/{user_id}", headers=csrf_headers(second_client)
    )
    assert deleted.status_code == 403

    create_admin = await second_client.post(
        "/admin/",
        json={"username": "another", "password": "AnotherPass1"},
        headers=csrf_headers(second_client),
    )
    assert create_admin.status_code == 403

    refund = await second_client.post(
        "/admin/billing/refund",
        json={"payment_id": "00000000-0000-0000-0000-000000000000", "reason": "Nope"},
        headers=csrf_headers(second_client),
    )
    assert refund.status_code == 403

    # Non-owner can still read admin views.
    assert (await second_client.get("/admin/overview")).status_code == 200
    assert (await second_client.get("/admin/users/")).status_code == 200
