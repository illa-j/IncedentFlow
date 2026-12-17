from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

import pytest

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import UserModel
from adapters.database.repositories import (
    IncidentRepository,
    MonitorCheckRepository,
    MonitorRepository,
    MonitorStatsRepository,
)
from adapters.wiring import build_probe_service
from domain.entities.monitor import Monitor, ProbeOutcome, ProbeResult
from domain.enums import MonitorStatus
from domain.exceptions import MonitorNotFoundError
from domain.services.probe import MonitorScheduler
from ports.services import HttpProbeClientInterface


class SequenceProbeClient(HttpProbeClientInterface):
    def __init__(self, results: list[ProbeResult]) -> None:
        self.results = list(results)

    async def probe(self, monitor) -> ProbeResult:
        return self.results.pop(0)


def _monitor(
    user_id: uuid.UUID,
    *,
    next_check_at: datetime | None = None,
    is_active: bool = True,
    interval_seconds: int = 60,
    failure_threshold: int = 2,
) -> Monitor:
    return Monitor(
        id=uuid.uuid7(),
        user_id=user_id,
        name="API",
        url="https://1.1.1.1/health",
        method="GET",
        expected_status=200,
        interval_seconds=interval_seconds,
        timeout_seconds=10,
        is_active=is_active,
        status=MonitorStatus.pending,
        consecutive_failures=0,
        failure_threshold=failure_threshold,
        last_status_code=None,
        last_latency_ms=None,
        last_error=None,
        last_checked_at=None,
        next_check_at=next_check_at or datetime.now(UTC),
    )


async def test_probe_state_transitions_and_incident_lifecycle(session):
    user = UserModel(telegram_id=933_001, first_name="Probe")
    session.add(user)
    await session.flush()
    manager = DatabaseManager(session)
    monitor_repo = MonitorRepository(manager)
    check_repo = MonitorCheckRepository(manager)
    stats_repo = MonitorStatsRepository(manager)
    incident_repo = IncidentRepository(manager)
    monitor = await monitor_repo.create(_monitor(user.id))

    probe_service = build_probe_service(
        manager,
        region="test-region",
        probe_client=SequenceProbeClient(
            [
                ProbeResult(
                    ok=False,
                    status_code=500,
                    latency_ms=100,
                    error_message="Expected 200, got 500",
                ),
                ProbeResult(
                    ok=False,
                    status_code=500,
                    latency_ms=100,
                    error_message="Expected 200, got 500",
                ),
                ProbeResult(
                    ok=False,
                    status_code=500,
                    latency_ms=100,
                    error_message="Expected 200, got 500",
                ),
                ProbeResult(ok=True, status_code=200, latency_ms=40),
            ]
        ),
    )

    degraded = await probe_service.probe_monitor(monitor.id)
    assert degraded.monitor_status == MonitorStatus.degraded
    assert degraded.opened_incident_id is None
    assert degraded.resolved_incident_id is None
    assert degraded.check_id is not None
    current = await monitor_repo.find_by_id(monitor.id)
    assert current is not None
    assert current.consecutive_failures == 1
    assert current.status == MonitorStatus.degraded
    assert current.last_status_code == 500
    assert current.last_error == "Expected 200, got 500"
    assert current.last_checked_at is not None
    assert await incident_repo.find_open_probe_incident(monitor.id) is None

    opened = await probe_service.probe_monitor(monitor.id)
    assert opened.monitor_status == MonitorStatus.down
    assert opened.opened_incident_id is not None
    assert opened.resolved_incident_id is None
    incident_id = opened.opened_incident_id
    incident = await incident_repo.find_by_id(incident_id)
    assert incident is not None
    assert incident.title == "API is down"
    assert incident.severity == "major"
    assert incident.status == "investigating"
    assert incident.source == "probe"
    updates = await incident_repo.list_updates(incident_id)
    assert len(updates) == 1
    assert updates[0].author_type == "system"
    assert "Monitor detected as down" in updates[0].message

    still_down = await probe_service.probe_monitor(monitor.id)
    assert still_down.monitor_status == MonitorStatus.down
    assert still_down.opened_incident_id is None
    assert still_down.resolved_incident_id is None
    assert len(await incident_repo.list_updates(incident_id)) == 1

    recovered = await probe_service.probe_monitor(monitor.id)
    assert recovered.monitor_status == MonitorStatus.operational
    assert recovered.opened_incident_id is None
    assert recovered.resolved_incident_id == incident_id
    resolved_incident = await incident_repo.find_by_id(incident_id)
    assert resolved_incident is not None
    assert resolved_incident.status == "resolved"
    assert resolved_incident.resolved_at is not None
    updates = await incident_repo.list_updates(incident_id)
    assert len(updates) == 2
    assert updates[1].message == "Monitor recovered."
    assert updates[1].author_type == "system"

    final_monitor = await monitor_repo.find_by_id(monitor.id)
    assert final_monitor is not None
    assert final_monitor.status == MonitorStatus.operational
    assert final_monitor.consecutive_failures == 0
    assert final_monitor.last_status_code == 200
    assert final_monitor.last_latency_ms == 40
    assert final_monitor.last_error is None

    checks = await check_repo.list_by_monitor(monitor.id, limit=10)
    assert len(checks) == 4
    assert all(check.region == "test-region" for check in checks)

    summaries = await stats_repo.summaries_for_monitors(
        {monitor.id},
        start=datetime.now(UTC) - timedelta(hours=2),
        end=datetime.now(UTC) + timedelta(hours=2),
    )
    summary = summaries[monitor.id]
    assert summary.total_checks == 4
    assert summary.successful_checks == 1
    assert summary.avg_latency_ms == 85


async def test_probe_skips_inactive_and_missing_monitor(session):
    user = UserModel(telegram_id=933_002, first_name="Probe")
    session.add(user)
    await session.flush()
    manager = DatabaseManager(session)
    monitor_repo = MonitorRepository(manager)
    check_repo = MonitorCheckRepository(manager)
    inactive = await monitor_repo.create(_monitor(user.id, is_active=False))

    probe_service = build_probe_service(
        manager,
        region="test",
        probe_client=SequenceProbeClient([]),
    )
    skipped = await probe_service.probe_monitor(inactive.id)
    assert skipped == ProbeOutcome(
        monitor_id=inactive.id,
        monitor_status=MonitorStatus.pending,
        skipped=True,
    )
    assert await check_repo.list_by_monitor(inactive.id) == []

    with pytest.raises(MonitorNotFoundError):
        await probe_service.probe_monitor(uuid.uuid7())


async def test_scheduler_claim_due_advances_next_check(session):
    user = UserModel(telegram_id=933_003, first_name="Probe")
    session.add(user)
    await session.flush()
    manager = DatabaseManager(session)
    monitor_repo = MonitorRepository(manager)
    now = datetime.now(UTC)
    due_at = now - timedelta(seconds=10)
    active = await monitor_repo.create(
        _monitor(
            user.id,
            next_check_at=due_at,
            interval_seconds=60,
        )
    )
    inactive = await monitor_repo.create(
        _monitor(
            user.id,
            next_check_at=due_at,
            is_active=False,
        )
    )
    future = await monitor_repo.create(
        _monitor(
            user.id,
            next_check_at=now + timedelta(minutes=5),
        )
    )

    scheduler = MonitorScheduler(monitor_repo)
    claimed = await scheduler.claim_due(now, 10)
    assert [item.monitor_id for item in claimed] == [active.id]
    assert claimed[0].due_at == due_at

    refreshed = await monitor_repo.find_by_id(active.id)
    assert refreshed is not None
    assert refreshed.next_check_at >= now
    assert refreshed.next_check_at == due_at + timedelta(seconds=60)

    assert await scheduler.claim_due(now, 10) == []
    unchanged_inactive = await monitor_repo.find_by_id(inactive.id)
    assert unchanged_inactive is not None
    assert unchanged_inactive.next_check_at == due_at
    unchanged_future = await monitor_repo.find_by_id(future.id)
    assert unchanged_future is not None
    assert unchanged_future.next_check_at == now + timedelta(minutes=5)
