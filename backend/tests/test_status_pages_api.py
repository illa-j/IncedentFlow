from __future__ import annotations

from tests.helpers import csrf_headers, login_user

PUBLIC_URL = "https://1.1.1.1/health"


async def test_status_page_crud_attach_and_public_view(client, second_client):
    await login_user(client, telegram_id=932_101, username="status_user")
    monitor = (
        await client.post(
            "/monitors",
            json={"name": "Public API", "url": PUBLIC_URL},
            headers=csrf_headers(client),
        )
    ).json()
    monitor_id = monitor["id"]

    created = await client.post(
        "/status-pages",
        json={
            "title": "Acme Status",
            "slug": "acme-status",
            "description": "All systems operational",
            "is_public": False,
        },
        headers=csrf_headers(client),
    )
    assert created.status_code == 201, created.text
    page = created.json()
    page_id = page["id"]
    assert page["monitor_ids"] == []
    assert page["is_public"] is False

    conflict = await client.post(
        "/status-pages",
        json={"title": "Duplicate", "slug": "acme-status"},
        headers=csrf_headers(client),
    )
    assert conflict.status_code == 409

    reserved = await client.post(
        "/status-pages",
        json={"title": "Reserved", "slug": "admin"},
        headers=csrf_headers(client),
    )
    assert reserved.status_code == 422

    bad_slug = await client.post(
        "/status-pages",
        json={"title": "Bad", "slug": "Bad Slug"},
        headers=csrf_headers(client),
    )
    assert bad_slug.status_code == 422

    private_view = await second_client.get("/public/status/acme-status")
    assert private_view.status_code == 404

    updated = await client.patch(
        f"/status-pages/{page_id}",
        json={"title": "Acme Status Updated", "is_public": True},
        headers=csrf_headers(client),
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["is_public"] is True
    assert updated.json()["title"] == "Acme Status Updated"

    attached = await client.post(
        f"/status-pages/{page_id}/monitors",
        json={"monitor_id": monitor_id},
        headers=csrf_headers(client),
    )
    assert attached.status_code == 204
    duplicate_attach = await client.post(
        f"/status-pages/{page_id}/monitors",
        json={"monitor_id": monitor_id},
        headers=csrf_headers(client),
    )
    assert duplicate_attach.status_code == 409

    page_detail = await client.get(f"/status-pages/{page_id}")
    assert page_detail.json()["monitor_ids"] == [monitor_id]
    listing = await client.get("/status-pages")
    assert listing.json()[0]["id"] == page_id

    # Public endpoint is visible and has cache headers from the central policy.
    public = await second_client.get("/public/status/acme-status")
    assert public.status_code == 200, public.text
    assert public.headers["cache-control"].startswith("public")
    public_body = public.json()
    assert public_body["slug"] == "acme-status"
    assert public_body["title"] == "Acme Status Updated"
    assert public_body["description"] == "All systems operational"
    assert len(public_body["monitors"]) == 1
    public_monitor = public_body["monitors"][0]
    assert public_monitor["id"] == monitor_id
    assert public_monitor["name"] == "Public API"
    assert public_monitor["status"] == "pending"
    assert "url" not in public_monitor
    assert public_body["active_incidents"] == []

    # Manual incident shows up on the public status page with its timeline.
    incident = await client.post(
        f"/monitors/{monitor_id}/incidents",
        json={"title": "Public API issue", "message": "Looking into it"},
        headers=csrf_headers(client),
    )
    assert incident.status_code == 201, incident.text
    public_with_incident = await second_client.get(
        "/public/status/acme-status"
    )
    assert public_with_incident.status_code == 200
    active = public_with_incident.json()["active_incidents"]
    assert len(active) == 1
    assert active[0]["title"] == "Public API issue"
    assert active[0]["updates"][0]["message"] == "Looking into it"

    # A second user cannot attach their monitor to this page or mutate it.
    await login_user(second_client, telegram_id=932_102, username="status_other")
    other_monitor = (
        await second_client.post(
            "/monitors",
            json={"name": "Other API", "url": PUBLIC_URL},
            headers=csrf_headers(second_client),
        )
    ).json()
    assert (
        await second_client.patch(
            f"/status-pages/{page_id}",
            json={"title": "Hijack"},
            headers=csrf_headers(second_client),
        )
    ).status_code == 404
    assert (
        await second_client.post(
            f"/status-pages/{page_id}/monitors",
            json={"monitor_id": other_monitor["id"]},
            headers=csrf_headers(second_client),
        )
    ).status_code == 404

    detached = await client.delete(
        f"/status-pages/{page_id}/monitors/{monitor_id}",
        headers=csrf_headers(client),
    )
    assert detached.status_code == 204
    assert (
        await client.delete(
            f"/status-pages/{page_id}/monitors/{monitor_id}",
            headers=csrf_headers(client),
        )
    ).status_code == 404

    private_again = await client.patch(
        f"/status-pages/{page_id}",
        json={"is_public": False},
        headers=csrf_headers(client),
    )
    assert private_again.status_code == 200
    assert (
        await second_client.get("/public/status/acme-status")
    ).status_code == 404

    deleted = await client.delete(
        f"/status-pages/{page_id}", headers=csrf_headers(client)
    )
    assert deleted.status_code == 204
    assert (await client.get(f"/status-pages/{page_id}")).status_code == 404


async def test_status_page_attachment_requires_owned_monitor(client, second_client):
    await login_user(client, telegram_id=932_201, username="owner_user")
    await login_user(second_client, telegram_id=932_202, username="foreign_user")
    foreign_monitor = (
        await second_client.post(
            "/monitors",
            json={"name": "Foreign", "url": PUBLIC_URL},
            headers=csrf_headers(second_client),
        )
    ).json()
    page = (
        await client.post(
            "/status-pages",
            json={"title": "Owner page", "slug": "owner-page"},
            headers=csrf_headers(client),
        )
    ).json()
    response = await client.post(
        f"/status-pages/{page['id']}/monitors",
        json={"monitor_id": foreign_monitor["id"]},
        headers=csrf_headers(client),
    )
    assert response.status_code == 404
