from __future__ import annotations

import logging
import re
from typing import Any

import httpx

from adapters.settings import settings
from ports.services import (
    TelegramBotApiInterface,
    TelegramNotifierInterface,
)

_BOT_TOKEN_PATTERN = re.compile(r"bot\d+:[A-Za-z0-9_-]+")


class _TelegramTokenRedactionFilter(logging.Filter):
    """Keep httpx request logs from leaking the bot token embedded in URLs."""

    @staticmethod
    def _redact(value: object) -> object:
        if isinstance(value, str):
            return _BOT_TOKEN_PATTERN.sub("bot<redacted>", value)
        if value is None or isinstance(value, (int, float, bool)):
            return value
        # httpx logs request.url as an httpx.URL object, not a string.
        text = str(value)
        redacted = _BOT_TOKEN_PATTERN.sub("bot<redacted>", text)
        return redacted if redacted != text else value

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = _BOT_TOKEN_PATTERN.sub("bot<redacted>", record.msg)
        if isinstance(record.args, tuple):
            record.args = tuple(self._redact(arg) for arg in record.args)
        elif isinstance(record.args, dict):
            record.args = {
                key: self._redact(value)
                for key, value in record.args.items()
            }
        return True


def _install_httpx_redaction() -> None:
    logger = logging.getLogger("httpx")
    if not any(
        isinstance(existing, _TelegramTokenRedactionFilter)
        for existing in logger.filters
    ):
        logger.addFilter(_TelegramTokenRedactionFilter())


_install_httpx_redaction()


class TelegramNotifyError(Exception):
    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        retry_after: int | None = None,
        retryable: bool | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.retry_after = retry_after
        self._retryable = retryable

    @property
    def retryable(self) -> bool:
        if self._retryable is not None:
            return self._retryable
        if self.status_code is None:
            return True
        return self.status_code == 429 or self.status_code >= 500


class TelegramClient(TelegramNotifierInterface, TelegramBotApiInterface):
    def __init__(
        self,
        *,
        bot_token: str | None = None,
        api_base_url: str | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
        timeout: float = 10.0,
    ) -> None:
        telegram = settings.TELEGRAM_SETTINGS
        self._bot_token = (
            bot_token if bot_token is not None else telegram.BOT_TOKEN
        ).strip()
        self._api_base_url = (
            api_base_url
            if api_base_url is not None
            else telegram.TELEGRAM_API_BASE_URL
        ).rstrip("/")
        self._transport = transport
        self._timeout = timeout

    async def _request(
        self,
        method: str,
        payload: dict[str, Any] | None = None,
        *,
        request_timeout: float | None = None,
    ) -> dict[str, Any]:
        if not self._bot_token:
            raise TelegramNotifyError(
                "Telegram bot token is not configured.",
                retryable=False,
            )
        url = f"{self._api_base_url}/bot{self._bot_token}/{method}"
        try:
            async with httpx.AsyncClient(
                timeout=request_timeout or self._timeout,
                transport=self._transport,
            ) as client:
                response = await client.post(url, json=payload or {})
        except httpx.HTTPError as exc:
            raise TelegramNotifyError(
                "Telegram request failed.", retryable=True
            ) from exc

        if response.status_code >= 400:
            retry_after: int | None = None
            description: str | None = None
            body: Any = None
            try:
                body = response.json()
            except ValueError:
                body = None
            if isinstance(body, dict):
                parameters = body.get("parameters")
                if isinstance(parameters, dict):
                    value = parameters.get("retry_after")
                    if isinstance(value, int):
                        retry_after = value
                raw_description = body.get("description")
                if isinstance(raw_description, str) and raw_description.strip():
                    description = raw_description.strip()[:300]
            message = f"Telegram API error {response.status_code}."
            if description:
                message = (
                    f"Telegram API error {response.status_code}: {description}"
                )
            raise TelegramNotifyError(
                message,
                status_code=response.status_code,
                retry_after=retry_after,
            )

        try:
            data = response.json()
        except ValueError as exc:
            raise TelegramNotifyError(
                "Telegram returned an invalid response.", retryable=False
            ) from exc
        if not isinstance(data, dict):
            raise TelegramNotifyError(
                "Telegram returned an invalid response.", retryable=False
            )
        if data.get("ok") is False:
            raw_description = data.get("description")
            description = (
                raw_description.strip()[:300]
                if isinstance(raw_description, str) and raw_description.strip()
                else None
            )
            message = (
                f"Telegram API request failed: {description}"
                if description
                else "Telegram API request failed."
            )
            raise TelegramNotifyError(message, retryable=False)
        return data

    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> int | None:
        payload: dict[str, Any] = {
            "chat_id": chat_id,
            "text": text[:4096],
            "disable_web_page_preview": True,
        }
        if reply_markup is not None:
            payload["reply_markup"] = reply_markup
        data = await self._request("sendMessage", payload)
        result = data.get("result")
        if isinstance(result, dict):
            message_id = result.get("message_id")
            if isinstance(message_id, int):
                return message_id
        return None

    async def edit_message_text(
        self,
        chat_id: int,
        message_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> None:
        payload: dict[str, Any] = {
            "chat_id": chat_id,
            "message_id": message_id,
            "text": text[:4096],
            "disable_web_page_preview": True,
        }
        if reply_markup is not None:
            payload["reply_markup"] = reply_markup
        await self._request("editMessageText", payload)

    async def answer_callback_query(
        self,
        callback_query_id: str,
        *,
        text: str | None = None,
        show_alert: bool = False,
    ) -> None:
        payload: dict[str, Any] = {
            "callback_query_id": callback_query_id,
            "show_alert": show_alert,
        }
        if text is not None:
            payload["text"] = text[:200]
        await self._request("answerCallbackQuery", payload)

    async def get_updates(
        self,
        offset: int,
        timeout: int,
        allowed_updates: list[str] | None = None,
    ) -> list[dict[str, Any]]:
        payload: dict[str, Any] = {"offset": offset, "timeout": timeout}
        if allowed_updates is not None:
            payload["allowed_updates"] = allowed_updates
        data = await self._request(
            "getUpdates",
            payload,
            request_timeout=max(float(self._timeout), float(timeout) + 10.0),
        )
        result = data.get("result")
        if not isinstance(result, list):
            return []
        return [item for item in result if isinstance(item, dict)]

    async def delete_webhook(self, drop_pending_updates: bool = False) -> bool:
        data = await self._request(
            "deleteWebhook",
            {"drop_pending_updates": drop_pending_updates},
        )
        return bool(data.get("result", False))

    async def get_webhook_info(self) -> dict[str, Any]:
        data = await self._request("getWebhookInfo", {})
        result = data.get("result")
        return result if isinstance(result, dict) else {}

    async def set_my_commands(
        self, commands: list[dict[str, str]]
    ) -> bool:
        data = await self._request(
            "setMyCommands", {"commands": commands}
        )
        return bool(data.get("result", False))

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
        request_payload: dict[str, Any] = {
            "title": title[:32],
            "description": description[:255],
            "payload": payload[:128],
            "provider_token": provider_token,
            "currency": currency,
            "prices": prices,
        }
        if subscription_period is not None:
            request_payload["subscription_period"] = subscription_period
        data = await self._request("createInvoiceLink", request_payload)
        result = data.get("result")
        if not isinstance(result, str) or not result:
            raise TelegramNotifyError(
                "Telegram returned an invalid invoice link.", retryable=False
            )
        return result

    async def answer_pre_checkout_query(
        self,
        pre_checkout_query_id: str,
        *,
        ok: bool,
        error_message: str | None = None,
    ) -> None:
        payload: dict[str, Any] = {
            "pre_checkout_query_id": pre_checkout_query_id,
            "ok": ok,
        }
        if error_message:
            payload["error_message"] = error_message[:200]
        await self._request("answerPreCheckoutQuery", payload)

    async def refund_star_payment(
        self,
        user_id: int,
        telegram_payment_charge_id: str,
    ) -> bool:
        data = await self._request(
            "refundStarPayment",
            {
                "user_id": user_id,
                "telegram_payment_charge_id": telegram_payment_charge_id,
            },
        )
        return bool(data.get("result", False))

    async def get_my_star_balance(self) -> dict[str, Any]:
        data = await self._request("getMyStarBalance", {})
        result = data.get("result")
        return result if isinstance(result, dict) else {}

    async def get_star_transactions(
        self, offset: int = 0, limit: int = 100
    ) -> list[dict[str, Any]]:
        data = await self._request(
            "getStarTransactions",
            {"offset": offset, "limit": min(max(limit, 1), 100)},
        )
        result = data.get("result")
        if not isinstance(result, dict):
            return []
        transactions = result.get("transactions")
        if not isinstance(transactions, list):
            return []
        return [item for item in transactions if isinstance(item, dict)]

    async def edit_user_star_subscription(
        self,
        user_id: int,
        telegram_payment_charge_id: str,
        *,
        is_canceled: bool,
    ) -> bool:
        data = await self._request(
            "editUserStarSubscription",
            {
                "user_id": user_id,
                "telegram_payment_charge_id": telegram_payment_charge_id,
                "is_canceled": is_canceled,
            },
        )
        return bool(data.get("result", False))
