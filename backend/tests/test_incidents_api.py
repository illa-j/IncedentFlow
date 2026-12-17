from __future__ import annotations

from tests.helpers import csrf_headers, login_user

PUBLIC_URL = "https://1.1.1.1/health"


async def test_manual_incident_lifecycle_and_filters(client, second_client):
    await login_user(client, telegram_id=931_101, username="incident_user")
    monitor = (
        await client.post(
            "/monitors",
            json={"name": "Checkout API", "url": PUBLIC_URL},
            headers=csrf_headers(client),
        )
    ).json()
    monitor_id = monitor["id"]

    created = await client.post(
        f"/monitors/{monitor_id}/incidents",
        json={
            "title": "Manual issue",
            "severity": "minor",
            "message": "Investigating manually",
        },
        headers=csrf_headers(client),
    )
    assert created.status_code == 201, created.text
    body = created.json()
    incident_id = body["id"]
    assert body["status"] == "investigating"
    assert body["source"] == "manual"
    assert body["monitor_name"] == "Checkout API"
    assert len(body["updates"]) == 1
    assert body["updates"][0]["author_type"] == "user"
    assert body["updates"][0]["message"] == "Investigating manually"

    listing = await client.get("/incidents")
    assert listing.status_code == 200
    assert listing.json()[0]["id"] == incident_id
    assert (
        await client.get("/incidents", params={"status": "investigating"})
    ).json()[0]["id"] == incident_id
    assert (
        await client.get("/incidents", params={"severity": "minor"})
    ).json()[0]["id"] == incident_id
    assert (
        await client.get("/incidents", params={"monitor_id": monitor_id})
    ).json()[0]["id"] == incident_id
    assert (
        await client.get("/incidents", params={"status": "resolved"})
    ).json() == []

    detail = await client.get(f"/incidents/{incident_id}")
    assert detail.status_code == 200
    assert detail.json()["id"] == incident_id

    updated = await client.post(
        f"/incidents/{incident_id}/updates",
        json={"message": "Root cause found", "status": "identified"},
        headers=csrf_headers(client),
    )
    assert updated.status_code == 201, updated.text
    updated_body = updated.json()
    assert updated_body["status"] == "identified"
    assert updated_body["resolved_at"] is None
    assert len(updated_body["updates"]) == 2
    assert updated_body["updates"][-1]["status"] == "identified"

    resolved = await client.post(
        f"/incidents/{incident_id}/updates",
        json={"status": "resolved"},
        headers=csrf_headers(client),
    )
    assert resolved.status_code == 201, resolved.text
    resolved_body = resolved.json()
    assert resolved_body["status"] == "resolved"
    assert resolved_body["resolved_at"] is not None
    assert resolved_body["updates"][-1]["message"] == "Status changed to resolved."

    reopen = await client.post(
        f"/incidents/{incident_id}/updates",
        json={"message": "Reopen", "status": "monitoring"},
        headers=csrf_headers(client),
    )
    assert reopen.status_code == 409, reopen.text

    note_on_resolved = await client.post(
        f"/incidents/{incident_id}/updates",
        json={"message": "Postmortem note"},
        headers=csrf_headers(client),
    )
    assert note_on_resolved.status_code == 201, note_on_resolved.text
    assert len(note_on_resolved.json()["updates"]) == 4

    invalid = await client.post(
        f"/incidents/{incident_id}/updates",
        json={},
        headers=csrf_headers(client),
    )
    assert invalid.status_code == 422

    await login_user(second_client, telegram_id=931_102, username="incident_other")
    assert (await second_client.get("/incidents")).json() == []
    assert (
        await second_client.get(f"/incidents/{incident_id}")
    ).status_code == 404
    assert (
        await second_client.post(
            f"/incidents/{incident_id}/updates",
            json={"message": "Nope"},
            headers=csrf_headers(second_client),
        )
    ).status_code == 404
    assert (
        await second_client.post(
            f"/monitors/{monitor_id}/incidents",
            json={"title": "Nope"},
            headers=csrf_headers(second_client),
        )
    ).status_code == 404
