from __future__ import annotations

from uuid import UUID

from adapters.database.database_manager import DatabaseManager
from adapters.wiring import build_probe_service
from domain.entities.monitor import ProbeResult
from ports.services import HttpProbeClientInterface
from tests.helpers import csrf_headers, login_user

PUBLIC_URL = "https://1.1.1.1/health"


class SequenceProbeClient(HttpProbeClientInterface):
    def __init__(self, results: list[ProbeResult]) -> None:
        self.results = list(results)

    async def probe(self, monitor) -> ProbeResult:
        return self.results.pop(0)


async def test_monitor_crud_and_ownership(client, second_client):
    user = await login_user(client, telegram_id=930_101, username="monitor_user")
    created = await client.post(
        "/monitors",
        json={"name": "  API  ", "url": PUBLIC_URL},
        headers=csrf_headers(client),
    )
    assert created.status_code == 201, created.text
    body = created.json()
    monitor_id = body["id"]
    assert body["name"] == "API"
    assert body["status"] == "pending"
    assert body["method"] == "GET"
    assert body["expected_status"] == 200
    assert body["uptime_24h"] is None
    assert body["created_at"] is not None

    listing = await client.get("/monitors")
    assert listing.status_code == 200
    assert [item["id"] for item in listing.json()] == [monitor_id]
    assert (
        await client.get("/monitors", params={"search": "api"})
    ).json()[0]["id"] == monitor_id
    assert (
        await client.get("/monitors", params={"status": "pending"})
    ).json()[0]["id"] == monitor_id

    detail = await client.get(f"/monitors/{monitor_id}")
    assert detail.status_code == 200, detail.text
    assert detail.json()["recent_checks"] == []

    patched = await client.patch(
        f"/monitors/{monitor_id}",
        json={"name": "API v2", "interval_seconds": 120},
        headers=csrf_headers(client),
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["name"] == "API v2"
    assert patched.json()["interval_seconds"] == 120

    triggered = await client.post(
        f"/monitors/{monitor_id}/check", headers=csrf_headers(client)
    )
    assert triggered.status_code == 202, triggered.text
    assert triggered.json()["message"] == "Check scheduled"

    await login_user(second_client, telegram_id=930_102, username="other_user")
    assert (await second_client.get("/monitors")).json() == []
    assert (await second_client.get(f"/monitors/{monitor_id}")).status_code == 404
    assert (
        await second_client.patch(
            f"/monitors/{monitor_id}",
            json={"name": "Hijack"},
            headers=csrf_headers(second_client),
        )
    ).status_code == 404
    assert (
        await second_client.post(
            f"/monitors/{monitor_id}/check", headers=csrf_headers(second_client)
        )
    ).status_code == 404
    assert (
        await second_client.get(f"/monitors/{monitor_id}/checks")
    ).status_code == 404
    assert (
        await second_client.get(f"/monitors/{monitor_id}/stats")
    ).status_code == 404
    assert (
        await second_client.delete(
            f"/monitors/{monitor_id}", headers=csrf_headers(second_client)
        )
    ).status_code == 404

    deleted = await client.delete(
        f"/monitors/{monitor_id}", headers=csrf_headers(client)
    )
    assert deleted.status_code == 204
    assert (await client.get(f"/monitors/{monitor_id}")).status_code == 404
    assert isinstance(user["id"], str)


async def test_monitor_validation_rejects_unsafe_and_invalid_input(client):
    await login_user(client, telegram_id=930_201, username="validate_user")
    unsafe = await client.post(
        "/monitors",
        json={"name": "Local", "url": "http://127.0.0.1/admin"},
        headers=csrf_headers(client),
    )
    assert unsafe.status_code == 422, unsafe.text
    assert unsafe.json()["errors"][0]["field"] == "url"

    localhost = await client.post(
        "/monitors",
        json={"name": "Localhost", "url": "http://localhost/"},
        headers=csrf_headers(client),
    )
    assert localhost.status_code == 422

    bad_scheme = await client.post(
        "/monitors",
        json={"name": "FTP", "url": "ftp://1.1.1.1/file"},
        headers=csrf_headers(client),
    )
    assert bad_scheme.status_code == 422

    blank_name = await client.post(
        "/monitors",
        json={"name": "   ", "url": PUBLIC_URL},
        headers=csrf_headers(client),
    )
    assert blank_name.status_code == 422

    too_fast = await client.post(
        "/monitors",
        json={"name": "Fast", "url": PUBLIC_URL, "interval_seconds": 10},
        headers=csrf_headers(client),
    )
    assert too_fast.status_code == 422


async def test_monitor_checks_stats_and_recent_checks(client, session):
    await login_user(client, telegram_id=930_301, username="stats_user")
    created = await client.post(
        "/monitors",
        json={"name": "Stats API", "url": PUBLIC_URL},
        headers=csrf_headers(client),
    )
    assert created.status_code == 201, created.text
    monitor_id = created.json()["id"]

    probe_service = build_probe_service(
        DatabaseManager(session),
        region="test",
        probe_client=SequenceProbeClient(
            [
                ProbeResult(ok=True, status_code=200, latency_ms=100),
                ProbeResult(
                    ok=False,
                    status_code=503,
                    latency_ms=50,
                    error_message="Expected 200, got 503",
                ),
            ]
        ),
    )
    first = await probe_service.probe_monitor(UUID(monitor_id))
    second = await probe_service.probe_monitor(UUID(monitor_id))
    assert first.check_id is not None
    assert second.check_id is not None

    checks = await client.get(
        f"/monitors/{monitor_id}/checks", params={"range": "24h"}
    )
    assert checks.status_code == 200, checks.text
    assert len(checks.json()) == 2

    stats = await client.get(
        f"/monitors/{monitor_id}/stats", params={"range": "24h"}
    )
    assert stats.status_code == 200, stats.text
    stats_body = stats.json()
    assert stats_body["uptime_percent"] == 50.0
    assert stats_body["avg_latency_ms"] == 75
    assert len(stats_body["points"]) == 1
    assert stats_body["points"][0]["total_checks"] == 2
    assert stats_body["points"][0]["successful_checks"] == 1

    detail = await client.get(f"/monitors/{monitor_id}")
    assert detail.status_code == 200
    assert len(detail.json()["recent_checks"]) == 2
    assert detail.json()["status"] == "degraded"
    assert detail.json()["uptime_24h"] == 50.0
    assert detail.json()["avg_latency_ms"] == 75

    invalid_range = await client.get(
        f"/monitors/{monitor_id}/checks", params={"range": "90d"}
    )
    assert invalid_range.status_code == 422
