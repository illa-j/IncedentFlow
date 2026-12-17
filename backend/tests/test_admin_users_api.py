from __future__ import annotations

from tests.helpers import csrf_headers, login_admin


async def test_admin_user_create_and_block(client):
    assert (await login_admin(client)).status_code == 204

    created = await client.post(
        "/admin/users/",
        json={
            "telegram_id": 987654321,
            "first_name": "Manual",
            "last_name": "User",
            "username": "manual_user",
            "language_code": "ru",
        },
        headers=csrf_headers(client),
    )
    assert created.status_code == 201, created.text
    user_id = created.json()["id"]
    assert created.json()["first_name"] == "Manual"
    assert created.json()["is_blocked"] is False

    blocked = await client.patch(
        f"/admin/users/{user_id}",
        json={"is_blocked": True},
        headers=csrf_headers(client),
    )
    assert blocked.status_code == 200, blocked.text
    assert blocked.json()["is_blocked"] is True

    listed = await client.get(
        "/admin/users/", params={"is_blocked": "true"}
    )
    assert listed.status_code == 200, listed.text
    assert any(item["id"] == user_id for item in listed.json())

    duplicate = await client.post(
        "/admin/users/",
        json={"telegram_id": 987654321, "first_name": "Duplicate"},
        headers=csrf_headers(client),
    )
    assert duplicate.status_code == 409

    removed = await client.delete(
        f"/admin/users/{user_id}", headers=csrf_headers(client)
    )
    assert removed.status_code == 204, removed.text
