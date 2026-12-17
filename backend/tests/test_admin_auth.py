from __future__ import annotations

from tests.helpers import (
    ADMIN_PASSWORD,
    csrf_headers,
    login_admin,
    telegram_auth_payload,
)


async def test_admin_login_and_me(client):
    response = await login_admin(client)
    assert response.status_code == 204, response.text
    assert client.cookies.get("ad_access_token")
    assert client.cookies.get("ad_refresh_token")

    me = await client.get("/admin/me")
    assert me.status_code == 200, me.text
    assert me.json()["username"] == "admin"
    assert me.json()["is_owner"] is True


async def test_trailing_slash_endpoints_accept_slashless_proxy_paths(client):
    login = await client.post(
        "/admin/login",
        json={"username": "admin", "password": ADMIN_PASSWORD},
    )
    assert login.status_code == 204, login.text

    users = await client.get("/admin/users?skip=0&limit=20")
    assert users.status_code == 200, users.text


async def test_wrong_password_is_rejected(client):
    response = await login_admin(client, password="WrongPass123")
    assert response.status_code == 401
    assert client.cookies.get("ad_access_token") is None


async def test_refresh_rotation_and_replay_revocation(client):
    assert (await login_admin(client)).status_code == 204
    old_refresh = client.cookies.get("ad_refresh_token")

    rotated = await client.post("/admin/refresh/", headers=csrf_headers(client))
    assert rotated.status_code == 204, rotated.text
    new_refresh = client.cookies.get("ad_refresh_token")
    assert new_refresh and new_refresh != old_refresh

    for cookie in client.cookies.jar:
        if cookie.name == "ad_refresh_token":
            cookie.value = old_refresh
    replay = await client.post("/admin/refresh/", headers=csrf_headers(client))
    assert replay.status_code == 401
    assert client.cookies.get("ad_access_token") is None
    assert client.cookies.get("ad_refresh_token") is None


async def test_logout_revokes_the_session(client):
    assert (await login_admin(client)).status_code == 204
    access = client.cookies.get("ad_access_token")
    refresh = client.cookies.get("ad_refresh_token")

    assert (await client.post("/admin/logout/", headers=csrf_headers(client))).status_code == 204

    client.cookies.clear()
    client.cookies.set("ad_access_token", access, domain="testserver.local")
    assert (await client.get("/admin/me")).status_code == 401

    client.cookies.clear()
    client.cookies.set("ad_refresh_token", refresh, domain="testserver.local")
    await client.get("/health")  # rotate the CSRF cookie back in
    assert (
        await client.post("/admin/refresh/", headers=csrf_headers(client))
    ).status_code == 401


async def test_password_change_revokes_existing_sessions(client):
    assert (await login_admin(client)).status_code == 204
    old_access = client.cookies.get("ad_access_token")

    changed = await client.patch(
        "/admin/change-password/",
        json={
            "old_password": ADMIN_PASSWORD,
            "new_password": "ChangedPass2",
        },
        headers=csrf_headers(client),
    )
    assert changed.status_code == 200, changed.text

    client.cookies.clear()
    client.cookies.set("ad_access_token", old_access, domain="testserver.local")
    assert (await client.get("/admin/me")).status_code == 401

    client.cookies.clear()
    assert (
        await login_admin(client, password=ADMIN_PASSWORD)
    ).status_code == 401
    assert (
        await login_admin(client, password="ChangedPass2")
    ).status_code == 204


async def test_only_owner_creates_and_deletes_admins(client, second_client):
    assert (await login_admin(client)).status_code == 204
    created = await client.post(
        "/admin/",
        json={"username": "peer", "password": "PeerPass123"},
        headers=csrf_headers(client),
    )
    assert created.status_code == 201, created.text
    peer_id = created.json()["id"]

    assert (await login_admin(second_client, username="peer", password="PeerPass123")).status_code == 204

    refused = await second_client.post(
        "/admin/",
        json={"username": "third", "password": "ThirdPass123"},
        headers=csrf_headers(second_client),
    )
    assert refused.status_code == 403

    refused_delete = await second_client.delete(
        f"/admin/{peer_id}", headers=csrf_headers(second_client)
    )
    assert refused_delete.status_code == 403

    allowed = await client.delete(
        f"/admin/{peer_id}", headers=csrf_headers(client)
    )
    assert allowed.status_code == 204
    assert (await second_client.get("/admin/me")).status_code == 401


async def test_owner_cannot_delete_itself(client):
    assert (await login_admin(client)).status_code == 204
    me = (await client.get("/admin/me")).json()

    response = await client.delete(
        f"/admin/{me['id']}", headers=csrf_headers(client)
    )
    assert response.status_code == 400


async def test_non_owner_cannot_change_another_password(client, second_client):
    assert (await login_admin(client)).status_code == 204
    created = await client.post(
        "/admin/",
        json={"username": "peer", "password": "PeerPass123"},
        headers=csrf_headers(client),
    )
    assert created.status_code == 201

    assert (await login_admin(second_client, username="peer", password="PeerPass123")).status_code == 204
    response = await second_client.patch(
        "/admin/change-password/",
        json={
            "username": "admin",
            "old_password": ADMIN_PASSWORD,
            "new_password": "ChangedPass2",
        },
        headers=csrf_headers(second_client),
    )
    assert response.status_code == 403


async def test_admin_user_management_and_blocking(client, second_client):
    # The user logs in through Telegram in a separate client.
    assert (
        await second_client.post(
            "/users/login/", json=telegram_auth_payload(910_201)
        )
    ).status_code == 204
    user_id = (await second_client.get("/users/me/")).json()["id"]

    assert (await login_admin(client)).status_code == 204
    listing = await client.get("/admin/users/")
    assert listing.status_code == 200
    assert any(item["id"] == user_id for item in listing.json())

    no_change = await client.patch(
        f"/admin/users/{user_id}",
        json={"first_name": None, "is_blocked": None},
        headers=csrf_headers(client),
    )
    assert no_change.status_code == 200, no_change.text
    assert no_change.json()["first_name"] == "Tester"
    assert no_change.json()["is_blocked"] is False

    blocked = await client.patch(
        f"/admin/users/{user_id}",
        json={"is_blocked": True},
        headers=csrf_headers(client),
    )
    assert blocked.status_code == 200, blocked.text
    assert blocked.json()["is_blocked"] is True

    denied = await second_client.get("/users/me/")
    # Blocking revokes refresh sessions, so the existing access token is
    # rejected before the account-level block check runs.
    assert denied.status_code == 401

    deleted = await client.delete(
        f"/admin/users/{user_id}", headers=csrf_headers(client)
    )
    assert deleted.status_code == 204
    assert (await client.get("/admin/users/count")).json()["total"] == 0


async def test_csrf_is_required_for_cookie_sessions(client):
    assert (await login_admin(client)).status_code == 204
    response = await client.post("/admin/logout/")
    assert response.status_code == 403
    assert (await client.get("/admin/me")).status_code == 200


async def test_anonymous_callers_are_refused(client):
    assert (await client.get("/admin/")).status_code == 401
    assert (await client.get("/admin/users/")).status_code == 401
    assert (await client.get("/users/me/")).status_code == 401


async def test_weak_password_is_rejected_without_echoing_it(client):
    assert (await login_admin(client)).status_code == 204
    response = await client.post(
        "/admin/",
        json={"username": "weak", "password": "secret"},
        headers=csrf_headers(client),
    )
    assert response.status_code == 422
    assert "secret" not in response.text
