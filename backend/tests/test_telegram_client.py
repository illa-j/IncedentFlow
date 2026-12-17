from __future__ import annotations

import json
import logging

import httpx
import pytest

from adapters.telegram import TelegramClient, TelegramNotifyError
from adapters.telegram.client import _TelegramTokenRedactionFilter


async def test_telegram_client_posts_send_message():
    captured: list[tuple[str, dict]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append((str(request.url), json.loads(request.content)))
        return httpx.Response(200, json={"ok": True, "result": {}})

    client = TelegramClient(
        bot_token="123:token",
        api_base_url="https://telegram.example",
        transport=httpx.MockTransport(handler),
    )
    await client.send_message(42, "Hello")

    assert captured == [
        (
            "https://telegram.example/bot123:token/sendMessage",
            {
                "chat_id": 42,
                "text": "Hello",
                "disable_web_page_preview": True,
            },
        )
    ]


async def test_telegram_client_send_message_returns_message_id_and_markup():
    captured: list[dict] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append(json.loads(request.content))
        return httpx.Response(
            200, json={"ok": True, "result": {"message_id": 77}}
        )

    client = TelegramClient(
        bot_token="123:token",
        api_base_url="https://telegram.example",
        transport=httpx.MockTransport(handler),
    )
    markup = {
        "inline_keyboard": [
            [{"text": "Resolve", "callback_data": "incident:resolve:1"}]
        ]
    }
    message_id = await client.send_message(
        42, "Hello", reply_markup=markup
    )

    assert message_id == 77
    assert captured[0]["reply_markup"] == markup


async def test_telegram_client_supports_edit_answers_and_updates():
    captured: list[tuple[str, dict]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append((request.url.path, json.loads(request.content)))
        if request.url.path.endswith("/getUpdates"):
            result = [{"update_id": 10, "message": {"text": "/start"}}]
        elif request.url.path.endswith("/getWebhookInfo"):
            result = {"url": "", "pending_update_count": 0}
        else:
            result = True
        return httpx.Response(200, json={"ok": True, "result": result})

    client = TelegramClient(
        bot_token="123:token",
        api_base_url="https://telegram.example",
        transport=httpx.MockTransport(handler),
    )

    await client.edit_message_text(42, 77, "Updated", reply_markup={"a": 1})
    await client.answer_callback_query(
        "cb-1", text="Done", show_alert=True
    )
    updates = await client.get_updates(11, 25, ["message", "callback_query"])
    assert updates == [{"update_id": 10, "message": {"text": "/start"}}]
    assert await client.delete_webhook(drop_pending_updates=True) is True
    info = await client.get_webhook_info()
    assert info == {"url": "", "pending_update_count": 0}
    assert (
        await client.set_my_commands(
            [{"command": "start", "description": "Start"}]
        )
        is True
    )

    paths = [path.rsplit("/", 1)[-1] for path, _ in captured]
    assert paths == [
        "editMessageText",
        "answerCallbackQuery",
        "getUpdates",
        "deleteWebhook",
        "getWebhookInfo",
        "setMyCommands",
    ]
    assert captured[0][1] == {
        "chat_id": 42,
        "message_id": 77,
        "text": "Updated",
        "disable_web_page_preview": True,
        "reply_markup": {"a": 1},
    }
    assert captured[1][1] == {
        "callback_query_id": "cb-1",
        "show_alert": True,
        "text": "Done",
    }
    assert captured[2][1] == {
        "offset": 11,
        "timeout": 25,
        "allowed_updates": ["message", "callback_query"],
    }
    assert captured[3][1] == {"drop_pending_updates": True}
    assert captured[5][1] == {
        "commands": [{"command": "start", "description": "Start"}]
    }


async def test_telegram_client_exposes_retry_after_for_429():
    client = TelegramClient(
        bot_token="123:token",
        api_base_url="https://telegram.example",
        transport=httpx.MockTransport(
            lambda request: httpx.Response(
                429,
                json={
                    "ok": False,
                    "description": "Too Many Requests",
                    "parameters": {"retry_after": 7},
                },
            )
        ),
    )

    with pytest.raises(TelegramNotifyError) as exc_info:
        await client.send_message(42, "Hello")

    assert exc_info.value.status_code == 429
    assert exc_info.value.retry_after == 7
    assert exc_info.value.retryable is True


async def test_telegram_client_marks_4xx_as_non_retryable():
    client = TelegramClient(
        bot_token="123:token",
        api_base_url="https://telegram.example",
        transport=httpx.MockTransport(
            lambda request: httpx.Response(
                400,
                json={
                    "ok": False,
                    "description": "Bad Request: chat not found",
                },
            )
        ),
    )

    with pytest.raises(TelegramNotifyError) as exc_info:
        await client.send_message(42, "Hello")

    assert exc_info.value.status_code == 400
    assert exc_info.value.retryable is False
    assert "Bad Request: chat not found" in str(exc_info.value)


def test_telegram_token_redaction_filter_scrubs_httpx_log_args():
    record = logging.LogRecord(
        name="httpx",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg='HTTP Request: %s %s "%s %d %s"',
        args=(
            "POST",
            httpx.URL(
                "https://api.telegram.org/bot123456:SECRET_TOKEN/getUpdates"
            ),
            "HTTP/1.1",
            200,
            "OK",
        ),
        exc_info=None,
    )

    assert _TelegramTokenRedactionFilter().filter(record) is True
    rendered = record.getMessage()
    assert "SECRET_TOKEN" not in rendered
    assert "bot<redacted>" in rendered
    assert "getUpdates" in rendered


async def test_telegram_client_supports_stars_invoice_and_refund_methods():
    captured: list[tuple[str, dict]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        method = request.url.path.rsplit("/", 1)[-1]
        payload = json.loads(request.content)
        captured.append((method, payload))
        if method == "createInvoiceLink":
            result: object = "https://t.me/invoice/1"
        elif method == "getMyStarBalance":
            result = {"amount": 190}
        elif method == "getStarTransactions":
            result = {"transactions": [{"id": "tx-1", "amount": 190}]}
        else:
            result = True
        return httpx.Response(200, json={"ok": True, "result": result})

    client = TelegramClient(
        bot_token="123:token",
        api_base_url="https://telegram.example",
        transport=httpx.MockTransport(handler),
    )

    invoice_url = await client.create_invoice_link(
        title="IncidentFlow Pro",
        description="Pro plan for 30 days",
        payload="pay_123",
        currency="XTR",
        prices=[{"label": "Pro", "amount": 190}],
    )
    await client.answer_pre_checkout_query(
        "pcq-1", ok=True
    )
    await client.answer_pre_checkout_query(
        "pcq-2", ok=False, error_message="bad amount"
    )
    assert await client.refund_star_payment(42, "charge-1") is True
    assert await client.get_my_star_balance() == {"amount": 190}
    assert await client.get_star_transactions(5, 10) == [
        {"id": "tx-1", "amount": 190}
    ]
    assert (
        await client.edit_user_star_subscription(
            42, "charge-1", is_canceled=True
        )
        is True
    )

    assert invoice_url == "https://t.me/invoice/1"
    assert [method for method, _ in captured] == [
        "createInvoiceLink",
        "answerPreCheckoutQuery",
        "answerPreCheckoutQuery",
        "refundStarPayment",
        "getMyStarBalance",
        "getStarTransactions",
        "editUserStarSubscription",
    ]
    assert captured[0][1] == {
        "title": "IncidentFlow Pro",
        "description": "Pro plan for 30 days",
        "payload": "pay_123",
        "provider_token": "",
        "currency": "XTR",
        "prices": [{"label": "Pro", "amount": 190}],
    }
    assert captured[1][1] == {
        "pre_checkout_query_id": "pcq-1",
        "ok": True,
    }
    assert captured[2][1] == {
        "pre_checkout_query_id": "pcq-2",
        "ok": False,
        "error_message": "bad amount",
    }
    assert captured[3][1] == {
        "user_id": 42,
        "telegram_payment_charge_id": "charge-1",
    }
    assert captured[5][1] == {"offset": 5, "limit": 10}
    assert captured[6][1] == {
        "user_id": 42,
        "telegram_payment_charge_id": "charge-1",
        "is_canceled": True,
    }


async def test_telegram_client_network_error_is_retryable():
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("connection failed", request=request)

    client = TelegramClient(
        bot_token="123:token",
        api_base_url="https://telegram.example",
        transport=httpx.MockTransport(handler),
    )

    with pytest.raises(TelegramNotifyError) as exc_info:
        await client.send_message(42, "Hello")

    assert exc_info.value.status_code is None
    assert exc_info.value.retryable is True
