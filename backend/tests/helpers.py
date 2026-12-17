from __future__ import annotations

import hashlib
import hmac
import json
import time
from typing import Any
from urllib.parse import urlencode

import httpx

from adapters.settings import settings

BOT_TOKEN = "123456:TESTBOTTOKEN"
ADMIN_PASSWORD = "TestsAdmin1!"


def csrf_headers(client: httpx.AsyncClient) -> dict[str, str]:
    token = client.cookies.get(settings.WEB_SETTINGS.CSRF_COOKIE_NAME)
    if not token:
        raise AssertionError("no CSRF cookie on the client; log in first")
    return {settings.WEB_SETTINGS.CSRF_HEADER_NAME: token}


async def login_admin(
    client: httpx.AsyncClient,
    *,
    username: str = "admin",
    password: str = ADMIN_PASSWORD,
) -> httpx.Response:
    return await client.post(
        "/admin/login/", json={"username": username, "password": password}
    )


def telegram_auth_payload(
    telegram_id: int,
    *,
    bot_token: str = BOT_TOKEN,
    first_name: str = "Tester",
    username: str | None = "tester_user",
    auth_date: int | None = None,
) -> dict[str, Any]:
    data: dict[str, Any] = {
        "id": telegram_id,
        "first_name": first_name,
        "auth_date": int(auth_date if auth_date is not None else time.time()),
    }
    if username is not None:
        data["username"] = username
    check_string = "\n".join(f"{key}={data[key]}" for key in sorted(data))
    secret = hashlib.sha256(bot_token.encode()).digest()
    data["hash"] = hmac.new(
        secret, check_string.encode(), hashlib.sha256
    ).hexdigest()
    return data


def telegram_webapp_init_data(
    telegram_id: int,
    *,
    bot_token: str = BOT_TOKEN,
    first_name: str = "Tester",
    username: str | None = "tester_user",
    auth_date: int | None = None,
) -> str:
    user: dict[str, Any] = {
        "id": telegram_id,
        "first_name": first_name,
        "language_code": "en",
    }
    if username is not None:
        user["username"] = username

    fields: dict[str, str] = {
        "auth_date": str(int(auth_date if auth_date is not None else time.time())),
        "query_id": "AAHdF6IQAAAAAN0XohDhrOrc",
        "user": json.dumps(user, separators=(",", ":"), ensure_ascii=False),
    }
    check_string = "\n".join(f"{key}={fields[key]}" for key in sorted(fields))
    secret = hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()
    fields["hash"] = hmac.new(
        secret, check_string.encode(), hashlib.sha256
    ).hexdigest()
    return urlencode(fields)


async def login_user(
    client: httpx.AsyncClient,
    *,
    telegram_id: int,
    username: str = "tester_user",
) -> dict[str, Any]:
    response = await client.post(
        "/users/login/",
        json=telegram_auth_payload(telegram_id, username=username),
    )
    assert response.status_code == 204, response.text
    profile = await client.get("/users/me/")
    assert profile.status_code == 200, profile.text
    return profile.json()
