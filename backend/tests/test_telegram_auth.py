from __future__ import annotations

import time

import pytest

from adapters.settings import settings
from domain.exceptions import TelegramAuthError
from domain.services.telegram_auth import (
    verify_webapp_init_data,
    verify_widget_payload,
)
from tests.helpers import (
    BOT_TOKEN,
    telegram_auth_payload,
    telegram_webapp_init_data,
)


def test_valid_widget_payload_is_accepted():
    payload = telegram_auth_payload(910_001)

    assert verify_widget_payload(payload, [BOT_TOKEN]) == 910_001


def test_valid_init_data_is_accepted():
    init_data = telegram_webapp_init_data(910_002)

    parsed = verify_webapp_init_data(init_data, [BOT_TOKEN])

    assert parsed["id"] == 910_002
    assert parsed["user"]["first_name"] == "Tester"


def test_tampered_init_data_is_refused():
    init_data = telegram_webapp_init_data(910_003)
    tampered = init_data.replace("910003", "999999")

    with pytest.raises(TelegramAuthError):
        verify_webapp_init_data(tampered, [BOT_TOKEN])


def test_expired_init_data_is_refused():
    init_data = telegram_webapp_init_data(
        910_004, auth_date=int(time.time()) - 7200
    )

    with pytest.raises(TelegramAuthError, match="outdated"):
        verify_webapp_init_data(init_data, [BOT_TOKEN])


def test_widget_signature_is_not_accepted_as_init_data():
    payload = telegram_auth_payload(910_005)
    from urllib.parse import urlencode

    init_data = urlencode({key: str(value) for key, value in payload.items()})

    with pytest.raises(TelegramAuthError, match="Invalid Telegram hash"):
        verify_webapp_init_data(init_data, [BOT_TOKEN])


def test_init_data_is_not_accepted_as_widget_payload():
    from urllib.parse import parse_qsl

    init_data = telegram_webapp_init_data(910_006)
    payload = dict(parse_qsl(init_data))

    with pytest.raises(TelegramAuthError, match="Invalid Telegram hash"):
        verify_widget_payload(payload, [BOT_TOKEN])


def test_missing_bot_token_is_refused():
    with pytest.raises(TelegramAuthError, match="Bot token not configured"):
        verify_widget_payload(telegram_auth_payload(910_007), [])


def test_default_cookie_names_are_stable():
    # Guards against accidentally changing the public cookie contract.
    assert settings.WEB_SETTINGS.CLIENT_ACCESS_TOKEN_COOKIE == "cl_access_token"
    assert settings.WEB_SETTINGS.ADMIN_ACCESS_TOKEN_COOKIE == "ad_access_token"
