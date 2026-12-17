from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import BillingPaymentModel, UserModel
from adapters.wiring import (
    build_billing_service,
    build_telegram_bot_service,
)
from domain.enums import BillingPlan, PaymentStatus
from ports.services import TelegramBotApiInterface


class FakeStarsApi(TelegramBotApiInterface):
    def __init__(self) -> None:
        self.invoices: list[dict[str, Any]] = []
        self.sent: list[dict[str, Any]] = []
        self.pre_checkout_answers: list[dict[str, Any]] = []
        self.refunds: list[tuple[int, str]] = []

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


def _successful_payment_update(
    update_id: int,
    *,
    telegram_id: int,
    payload: str,
    charge_id: str,
    amount: int = 190,
    currency: str = "XTR",
) -> dict[str, Any]:
    return {
        "update_id": update_id,
        "message": {
            "message_id": update_id,
            "from": {"id": telegram_id, "first_name": "Payer"},
            "chat": {"id": telegram_id, "type": "private"},
            "successful_payment": {
                "currency": currency,
                "total_amount": amount,
                "invoice_payload": payload,
                "telegram_payment_charge_id": charge_id,
                "provider_payment_charge_id": f"provider-{charge_id}",
            },
        },
    }


async def test_stars_checkout_precheckout_and_successful_payment(session):
    manager = DatabaseManager(session)
    user = UserModel(telegram_id=961_001, first_name="Payer")
    session.add(user)
    await session.flush()
    api = FakeStarsApi()
    billing = build_billing_service(manager, telegram_api=api)
    bot = build_telegram_bot_service(
        manager,
        telegram_api=api,
        public_app_url="https://app.example",
        billing_service=billing,
    )

    checkout = await billing.create_checkout(user.id, "pro")
    payment = checkout.payment
    assert api.invoices[0]["currency"] == "XTR"
    assert api.invoices[0]["provider_token"] == ""

    await bot.handle_update(
        {
            "update_id": 1,
            "pre_checkout_query": {
                "id": "pcq-1",
                "from": {"id": 961_001},
                "currency": "XTR",
                "total_amount": 190,
                "invoice_payload": payment.invoice_payload,
            },
        }
    )
    assert api.pre_checkout_answers == [
        {"id": "pcq-1", "ok": True, "error_message": None}
    ]
    before_payment = await billing.get_status(user.id)
    assert before_payment.plan == BillingPlan.starter
    assert before_payment.expires_at is None

    await bot.handle_update(
        _successful_payment_update(
            2,
            telegram_id=961_001,
            payload=payment.invoice_payload,
            charge_id="charge-1",
        )
    )
    status = await billing.get_status(user.id)
    assert status.plan == BillingPlan.pro
    assert status.status.value == "active"
    assert status.expires_at is not None
    assert status.expires_at > datetime.now(UTC) + timedelta(days=29)
    assert any("Payment received" in item["text"] for item in api.sent)

    stored_payment = await session.scalar(
        select(BillingPaymentModel).where(BillingPaymentModel.id == payment.id)
    )
    assert stored_payment is not None
    assert stored_payment.status == "paid"
    assert stored_payment.telegram_payment_charge_id == "charge-1"

    # Duplicate successful_payment delivery must be idempotent.
    expires_before = status.expires_at
    await bot.handle_update(
        _successful_payment_update(
            3,
            telegram_id=961_001,
            payload=payment.invoice_payload,
            charge_id="charge-1",
        )
    )
    duplicate_status = await billing.get_status(user.id)
    assert duplicate_status.expires_at == expires_before
    assert sum("Payment received" in item["text"] for item in api.sent) == 1

    # Buying the same plan again extends the current period by 30 days.
    second_checkout = await billing.create_checkout(user.id, "pro")
    await bot.handle_update(
        _successful_payment_update(
            4,
            telegram_id=961_001,
            payload=second_checkout.payment.invoice_payload,
            charge_id="charge-2",
        )
    )
    extended = await billing.get_status(user.id)
    assert extended.expires_at is not None
    assert extended.expires_at > expires_before + timedelta(days=29)


async def test_precheckout_rejects_invalid_amount_wrong_user_and_replayed_payment(
    session,
):
    manager = DatabaseManager(session)
    payer = UserModel(telegram_id=961_101, first_name="Payer")
    other = UserModel(telegram_id=961_102, first_name="Other")
    session.add_all([payer, other])
    await session.flush()
    api = FakeStarsApi()
    billing = build_billing_service(manager, telegram_api=api)
    bot = build_telegram_bot_service(
        manager, telegram_api=api, billing_service=billing
    )
    checkout = await billing.create_checkout(payer.id, "pro")
    payload = checkout.payment.invoice_payload

    await bot.handle_update(
        {
            "update_id": 10,
            "pre_checkout_query": {
                "id": "pcq-bad-amount",
                "from": {"id": 961_101},
                "currency": "XTR",
                "total_amount": 1,
                "invoice_payload": payload,
            },
        }
    )
    assert api.pre_checkout_answers[-1]["ok"] is False
    assert "amount" in api.pre_checkout_answers[-1]["error_message"].lower()

    await bot.handle_update(
        {
            "update_id": 11,
            "pre_checkout_query": {
                "id": "pcq-wrong-user",
                "from": {"id": 961_102},
                "currency": "XTR",
                "total_amount": 190,
                "invoice_payload": payload,
            },
        }
    )
    assert api.pre_checkout_answers[-1]["ok"] is False
    assert "different Telegram account" in (
        api.pre_checkout_answers[-1]["error_message"]
    )

    await bot.handle_update(
        _successful_payment_update(
            12,
            telegram_id=961_101,
            payload=payload,
            charge_id="charge-bad-amount",
            amount=1,
        )
    )
    still_pending = await billing.get_status(payer.id)
    assert still_pending.plan == BillingPlan.starter
    stored = await session.scalar(
        select(BillingPaymentModel).where(
            BillingPaymentModel.invoice_payload == payload
        )
    )
    assert stored is not None
    assert stored.status == PaymentStatus.pending.value


async def test_refund_marks_payment_refunded_and_downgrades_subscription(session):
    manager = DatabaseManager(session)
    user = UserModel(telegram_id=961_201, first_name="Refund")
    session.add(user)
    await session.flush()
    api = FakeStarsApi()
    billing = build_billing_service(manager, telegram_api=api)
    checkout = await billing.create_checkout(user.id, "team")
    await billing.complete_successful_payment(
        {
            "currency": "XTR",
            "total_amount": 490,
            "invoice_payload": checkout.payment.invoice_payload,
            "telegram_payment_charge_id": "charge-refund",
            "provider_payment_charge_id": "provider-refund",
        },
        telegram_user_id=961_201,
    )
    active = await billing.get_status(user.id)
    assert active.plan == BillingPlan.team

    refunded = await billing.refund_payment(checkout.payment.id)
    assert refunded.status == PaymentStatus.refunded
    assert api.refunds == [(961_201, "charge-refund")]
    after = await billing.get_status(user.id)
    assert after.plan == BillingPlan.starter
    assert after.status.value == "expired"
