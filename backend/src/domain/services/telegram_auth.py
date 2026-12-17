"""Telegram signature verification for both login paths.

Telegram signs Login Widget payloads and MiniApp ``initData`` with **different**
secrets:

* Login Widget: ``secret = SHA256(bot_token)``;
* MiniApp ``initData``: ``secret = HMAC_SHA256(key="WebAppData", msg=bot_token)``.

Keeping both in one module makes the "which secret" rule explicit: mixing them
up would let one login path open the other.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import re
import time
from urllib.parse import parse_qsl, unquote

from domain.exceptions import TelegramAuthError

MAX_AGE_SECONDS = 3600
FUTURE_SKEW_SECONDS = 60

# ``hash`` is the signature itself and is not part of the check string.
_EXCLUDED_FIELDS = frozenset({"hash"})


def _data_check_string(data: dict, excluded: frozenset[str]) -> str:
    fields = {
        key: str(value)
        for key, value in data.items()
        if key not in excluded and value is not None
    }
    return "\n".join(f"{key}={fields[key]}" for key in sorted(fields))


def _signature_matches(
    bot_tokens: list[str],
    secret_key,
    check_string: str,
    received_hash: str,
) -> bool:
    if not re.fullmatch(r"[0-9a-f]{64}", received_hash):
        return False
    return any(
        hmac.compare_digest(
            hmac.new(secret_key(token), check_string.encode(), hashlib.sha256).hexdigest(),
            received_hash,
        )
        for token in bot_tokens
    )


def _widget_secret(bot_token: str) -> bytes:
    return hashlib.sha256(bot_token.encode()).digest()


def _webapp_secret(bot_token: str) -> bytes:
    return hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()


def _require_fresh_auth_date(data: dict) -> int:
    try:
        auth_date = int(data.get("auth_date", 0))
    except (TypeError, ValueError) as e:
        raise TelegramAuthError("Invalid auth_date") from e

    now = time.time()
    if now - auth_date > MAX_AGE_SECONDS or auth_date - now > FUTURE_SKEW_SECONDS:
        raise TelegramAuthError("Telegram auth data is outdated")
    return auth_date


def _require_telegram_id(raw_id: object) -> int:
    if raw_id is None:
        raise TelegramAuthError("Invalid Telegram ID")
    try:
        return int(raw_id)  # type: ignore[arg-type]
    except (TypeError, ValueError) as e:
        raise TelegramAuthError("Invalid Telegram ID") from e


def verify_widget_payload(data: dict, bot_tokens: list[str]) -> int:
    """Verify a Login Widget signature and return the Telegram user id."""
    received_hash = data.get("hash")
    if not received_hash:
        raise TelegramAuthError("Missing hash")
    if not bot_tokens:
        raise TelegramAuthError("Bot token not configured")

    check_string = _data_check_string(data, _EXCLUDED_FIELDS)
    if not _signature_matches(
        bot_tokens, _widget_secret, check_string, str(received_hash)
    ):
        raise TelegramAuthError("Invalid Telegram hash")

    _require_fresh_auth_date(data)
    return _require_telegram_id(data.get("id"))


def _check_with_fields(fields: dict[str, str], bot_tokens: list[str]) -> bool:
    received_hash = fields.get("hash", "")
    if not received_hash:
        return False
    check_string = _data_check_string(fields, _EXCLUDED_FIELDS)
    return _signature_matches(bot_tokens, _webapp_secret, check_string, received_hash)


def alternative_decodings_match(
    init_data: str, bot_tokens: list[str]
) -> dict[str, bool]:
    """Diagnostics only: would an alternative parsing of the same string verify?"""
    result = {"plus_preserved": False, "raw": False}
    try:
        pairs = [
            part.split("=", 1) for part in init_data.split("&") if "=" in part
        ]
        plus_preserved = {key: unquote(value) for key, value in pairs}
        result["plus_preserved"] = _check_with_fields(plus_preserved, bot_tokens)
        raw = {key: value for key, value in pairs}
        result["raw"] = _check_with_fields(raw, bot_tokens)
    except Exception:
        pass
    return result


def verify_webapp_init_data(init_data: str, bot_tokens: list[str]) -> dict:
    """Verify MiniApp ``initData`` and return its parsed fields."""
    if not init_data:
        raise TelegramAuthError("Missing init data")
    if not bot_tokens:
        raise TelegramAuthError("Bot token not configured")

    parsed = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = parsed.get("hash")
    if not received_hash:
        raise TelegramAuthError("Missing hash")

    check_string = _data_check_string(parsed, _EXCLUDED_FIELDS)
    if not _signature_matches(bot_tokens, _webapp_secret, check_string, received_hash):
        raise TelegramAuthError("Invalid Telegram hash")

    _require_fresh_auth_date(parsed)

    raw_user = parsed.get("user")
    if not raw_user:
        raise TelegramAuthError("Missing user in init data")
    try:
        user = json.loads(raw_user)
    except json.JSONDecodeError as e:
        raise TelegramAuthError("Invalid user in init data") from e
    if not isinstance(user, dict):
        raise TelegramAuthError("Invalid user in init data")

    parsed["user"] = user
    parsed["id"] = _require_telegram_id(user.get("id"))
    return parsed
