from __future__ import annotations

import asyncio
from typing import Any

import pytest

from adapters.telegram import TelegramNotifyError
from adapters.telegram.poller import TelegramBotPoller
from ports.services import TelegramBotApiInterface


class FakeRedis:
    def __init__(self) -> None:
        self.values: dict[str, str] = {}
        self.ttls_ms: dict[str, int] = {}
        self.set_calls: list[dict[str, object]] = []

    async def set(
        self,
        key: str,
        value: object,
        *,
        nx: bool = False,
        px: int | None = None,
        ex: int | None = None,
    ) -> bool:
        self.set_calls.append(
            {"key": key, "value": value, "nx": nx, "px": px, "ex": ex}
        )
        if nx and key in self.values:
            return False
        self.values[key] = str(value)
        if px is not None:
            self.ttls_ms[key] = px
        elif ex is not None:
            self.ttls_ms[key] = ex * 1000
        return True

    async def get(self, key: str) -> str | None:
        return self.values.get(key)

    async def exists(self, key: str) -> int:
        return 1 if key in self.values else 0

    async def eval(
        self, script: str, numkeys: int, *keys_and_args: object
    ) -> int:
        assert numkeys == 1
        key = str(keys_and_args[0])
        expected = str(keys_and_args[1])
        if self.values.get(key) != expected:
            return 0
        if "del" in script:
            self.values.pop(key, None)
            self.ttls_ms.pop(key, None)
            return 1
        if "pexpire" in script:
            self.ttls_ms[key] = int(keys_and_args[2])  # type: ignore[arg-type]
            return 1
        return 0


class SequencedApi(TelegramBotApiInterface):
    def __init__(self, responses: list[object]) -> None:
        self.responses = list(responses)
        self.calls: list[tuple[int, int, list[str] | None]] = []

    async def get_updates(
        self,
        offset: int,
        timeout: int,
        allowed_updates: list[str] | None = None,
    ) -> list[dict[str, Any]]:
        self.calls.append((offset, timeout, allowed_updates))
        if not self.responses:
            return []
        value = self.responses.pop(0)
        if isinstance(value, Exception):
            raise value
        return value  # type: ignore[return-value]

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


async def test_process_updates_skips_seen_and_advances_offset():
    redis = FakeRedis()
    redis.values["incidentflow:telegram:update-offset"] = "5"
    redis.values["incidentflow:telegram:seen:6"] = "1"
    processed: list[int] = []

    async def handler(update: dict[str, Any]) -> None:
        processed.append(update["update_id"])

    poller = TelegramBotPoller(
        api=SequencedApi([]), redis=redis, update_handler=handler
    )
    stop = asyncio.Event()
    lock_lost = asyncio.Event()

    ok = await poller._process_updates(
        [
            {"update_id": 5, "message": {}},
            {"update_id": 6, "message": {}},
            {"update_id": 7, "message": {}},
        ],
        stop,
        lock_lost,
    )

    assert ok is True
    assert processed == [5, 7]
    assert redis.values["incidentflow:telegram:update-offset"] == "8"
    assert "incidentflow:telegram:seen:5" in redis.values
    assert "incidentflow:telegram:seen:7" in redis.values


async def test_process_updates_retries_retryable_and_skips_non_retryable():
    redis = FakeRedis()
    attempts: list[int] = []

    async def failing_handler(update: dict[str, Any]) -> None:
        attempts.append(update["update_id"])
        raise TelegramNotifyError("busy", status_code=503)

    poller = TelegramBotPoller(
        api=SequencedApi([]), redis=redis, update_handler=failing_handler
    )
    stop = asyncio.Event()
    lock_lost = asyncio.Event()

    ok = await poller._process_updates(
        [{"update_id": 20, "message": {}}], stop, lock_lost
    )
    assert ok is False
    assert attempts == [20]
    assert "incidentflow:telegram:update-offset" not in redis.values
    assert "incidentflow:telegram:seen:20" not in redis.values

    async def non_retryable_handler(update: dict[str, Any]) -> None:
        raise TelegramNotifyError("bad", status_code=400)

    poller2 = TelegramBotPoller(
        api=SequencedApi([]),
        redis=redis,
        update_handler=non_retryable_handler,
    )
    ok = await poller2._process_updates(
        [{"update_id": 21, "message": {}}], stop, lock_lost
    )
    assert ok is True
    assert redis.values["incidentflow:telegram:update-offset"] == "22"
    assert "incidentflow:telegram:seen:21" in redis.values


async def test_process_updates_stops_on_handler_failure():
    redis = FakeRedis()
    redis.values["incidentflow:telegram:update-offset"] = "30"

    async def broken_handler(update: dict[str, Any]) -> None:
        raise RuntimeError("database unavailable")

    poller = TelegramBotPoller(
        api=SequencedApi([]), redis=redis, update_handler=broken_handler
    )
    ok = await poller._process_updates(
        [{"update_id": 30, "message": {}}],
        asyncio.Event(),
        asyncio.Event(),
    )
    assert ok is False
    assert redis.values["incidentflow:telegram:update-offset"] == "30"
    assert "incidentflow:telegram:seen:30" not in redis.values


async def test_poller_run_acquires_lock_processes_and_releases():
    redis = FakeRedis()
    api = SequencedApi(
        [
            [
                {"update_id": 1, "message": {"text": "/start"}},
                {"update_id": 2, "message": {"text": "/status"}},
            ],
            [],
        ]
    )
    stop = asyncio.Event()
    processed: list[int] = []

    async def handler(update: dict[str, Any]) -> None:
        processed.append(update["update_id"])
        if update["update_id"] == 2:
            stop.set()

    poller = TelegramBotPoller(
        api=api,
        redis=redis,
        update_handler=handler,
        poll_timeout_seconds=1,
        lock_ttl_seconds=10,
        heartbeat_ttl_seconds=10,
        instance_id="test-instance",
    )
    await poller.run(stop)

    assert processed == [1, 2]
    assert api.calls[0] == (0, 1, ["message", "callback_query", "pre_checkout_query"])
    assert redis.values["incidentflow:telegram:update-offset"] == "3"
    assert "incidentflow:telegram:seen:1" in redis.values
    assert "incidentflow:telegram:seen:2" in redis.values
    assert "incidentflow:telegram:poll-lock" not in redis.values
    assert "incidentflow:telegram:poller-heartbeat" in redis.values
    assert any(
        call["key"] == "incidentflow:telegram:poll-lock"
        and call["nx"] is True
        and call["px"] == 10_000
        for call in redis.set_calls
    )


async def test_poller_waits_when_lock_is_held_by_another_instance():
    redis = FakeRedis()
    redis.values["incidentflow:telegram:poll-lock"] = "other-instance"
    api = SequencedApi(
        [[{"update_id": 1, "message": {"text": "/start"}}]]
    )
    stop = asyncio.Event()

    async def handler(update: dict[str, Any]) -> None:
        raise AssertionError("should not process while lock is held")

    poller = TelegramBotPoller(
        api=api,
        redis=redis,
        update_handler=handler,
        lock_ttl_seconds=5,
        instance_id="test-instance",
    )

    async def stop_soon() -> None:
        await asyncio.sleep(0.05)
        stop.set()

    stopper = asyncio.create_task(stop_soon())
    await asyncio.wait_for(poller.run(stop), timeout=2)
    await stopper

    assert api.calls == []
    assert redis.values["incidentflow:telegram:poll-lock"] == "other-instance"


async def test_poller_retries_after_get_updates_error():
    redis = FakeRedis()
    api = SequencedApi(
        [
            TelegramNotifyError("busy", status_code=503),
            [{"update_id": 5, "message": {"text": "/start"}}],
        ]
    )
    stop = asyncio.Event()

    async def handler(update: dict[str, Any]) -> None:
        stop.set()

    poller = TelegramBotPoller(
        api=api,
        redis=redis,
        update_handler=handler,
        initial_backoff_seconds=0.01,
        max_backoff_seconds=0.02,
    )
    await asyncio.wait_for(poller.run(stop), timeout=2)

    assert len(api.calls) == 2
    assert redis.values["incidentflow:telegram:update-offset"] == "6"
    assert "incidentflow:telegram:poll-lock" not in redis.values


@pytest.mark.parametrize("status_code", [400, 401, 403, 404])
async def test_poller_handles_non_retryable_poll_errors(status_code):
    redis = FakeRedis()
    api = SequencedApi(
        [
            TelegramNotifyError("bad", status_code=status_code),
            [{"update_id": 9, "message": {"text": "/help"}}],
        ]
    )
    stop = asyncio.Event()

    async def handler(update: dict[str, Any]) -> None:
        stop.set()

    poller = TelegramBotPoller(
        api=api,
        redis=redis,
        update_handler=handler,
        initial_backoff_seconds=0.01,
        max_backoff_seconds=0.02,
    )
    await asyncio.wait_for(poller.run(stop), timeout=2)
    assert len(api.calls) == 2
    assert redis.values["incidentflow:telegram:update-offset"] == "10"
