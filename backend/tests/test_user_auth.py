from __future__ import annotations

import time

from tests.helpers import (
    csrf_headers,
    telegram_auth_payload,
    telegram_webapp_init_data,
)


async def test_widget_login_registers_and_returns_profile(client):
    response = await client.post(
        "/users/login/", json=telegram_auth_payload(910_101)
    )
    assert response.status_code == 204, response.text
    assert client.cookies.get("cl_auth_hint") == "1"

    profile = await client.get("/users/me/")
    assert profile.status_code == 200, profile.text
    body = profile.json()
    assert body["telegram_id"] == 910_101
    assert body["has_telegram"] is True
    assert body["has_google"] is False


async def test_widget_login_reuses_existing_account(client):
    first = telegram_auth_payload(910_102)
    assert (await client.post("/users/login/", json=first)).status_code == 204
    first_profile = (await client.get("/users/me/")).json()

    # A fresh signed payload (new auth_date/hash) logs the same account in again.
    client.cookies.clear()
    second = telegram_auth_payload(910_102, auth_date=int(time.time()) - 1)
    assert (await client.post("/users/login/", json=second)).status_code == 204
    second_profile = (await client.get("/users/me/")).json()
    assert second_profile["id"] == first_profile["id"]


async def test_replayed_telegram_payload_is_refused(client):
    payload = telegram_auth_payload(910_108)
    assert (await client.post("/users/login/", json=payload)).status_code == 204

    client.cookies.clear()
    replay = await client.post("/users/login/", json=payload)

    assert replay.status_code == 400
    assert "already used" in replay.json()["detail"]


async def test_forged_signature_does_not_create_a_user(client, session):
    from adapters.database import DatabaseManager
    from adapters.database.repositories import UserRepository

    payload = telegram_auth_payload(910_103)
    payload["hash"] = "0" * 64

    response = await client.post("/users/login/", json=payload)

    assert response.status_code == 400
    user = await UserRepository(DatabaseManager(session)).find_by_telegram_id(
        910_103
    )
    assert user is None


async def test_miniapp_login_returns_bearer_session(client):
    response = await client.post(
        "/users/login/miniapp/",
        json={"init_data": telegram_webapp_init_data(910_104)},
    )
    assert response.status_code == 200, response.text
    tokens = response.json()
    assert tokens["access_token"] and tokens["refresh_token"]

    client.cookies.clear()
    profile = await client.get(
        "/users/me/",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert profile.status_code == 200, profile.text
    assert profile.json()["telegram_id"] == 910_104

    logout = await client.post(
        "/users/logout/",
        json={"refresh_token": tokens["refresh_token"]},
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert logout.status_code == 204, logout.text

    revoked = await client.get(
        "/users/me/",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert revoked.status_code == 401


async def test_refresh_rotation_rejects_replay(client):
    assert (
        await client.post("/users/login/", json=telegram_auth_payload(910_105))
    ).status_code == 204
    old_refresh = client.cookies.get("cl_refresh_token")

    rotated = await client.post(
        "/users/refresh/", headers=csrf_headers(client)
    )
    assert rotated.status_code == 204, rotated.text
    new_refresh = client.cookies.get("cl_refresh_token")
    assert new_refresh and new_refresh != old_refresh

    for cookie in client.cookies.jar:
        if cookie.name == "cl_refresh_token":
            cookie.value = old_refresh
    replay = await client.post("/users/refresh/", headers=csrf_headers(client))
    assert replay.status_code == 401
    assert client.cookies.get("cl_access_token") is None
    assert client.cookies.get("cl_refresh_token") is None


async def test_logout_revokes_access_and_refresh(client):
    assert (
        await client.post("/users/login/", json=telegram_auth_payload(910_106))
    ).status_code == 204
    access = client.cookies.get("cl_access_token")
    refresh = client.cookies.get("cl_refresh_token")

    assert (
        await client.post("/users/logout/", headers=csrf_headers(client))
    ).status_code == 204

    client.cookies.clear()
    client.cookies.set("cl_access_token", access, domain="testserver.local")
    assert (await client.get("/users/me/")).status_code == 401

    client.cookies.clear()
    client.cookies.set("cl_refresh_token", refresh, domain="testserver.local")
    await client.get("/health")  # rotate the CSRF cookie back in
    assert (
        await client.post("/users/refresh/", headers=csrf_headers(client))
    ).status_code == 401


async def test_delete_account_removes_the_user(client, session):
    assert (
        await client.post("/users/login/", json=telegram_auth_payload(910_107))
    ).status_code == 204

    deleted = await client.delete("/users/me/", headers=csrf_headers(client))
    assert deleted.status_code == 204, deleted.text
    assert (await client.get("/users/me/")).status_code == 401


async def test_google_login_is_disabled_without_client_id(client):
    response = await client.post(
        "/users/login/google/", json={"credential": "x" * 32}
    )
    assert response.status_code == 501
