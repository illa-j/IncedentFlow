from __future__ import annotations

import uuid
from contextlib import asynccontextmanager
from datetime import UTC, datetime, timedelta

import pytest
from arq import Retry

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import (
    MonitorCheckModel,
    MonitorStatsHourlyModel,
    TelegramLinkTokenModel,
    UserModel,
)
from adapters.database.repositories import MonitorRepository
from adapters.telegram import TelegramNotifyError
from adapters.worker import tasks
from domain.entities.monitor import Monitor, ProbeOutcome
from domain.enums import MonitorStatus


class FakeRedis:
    def __init__(self) -> None:
        self.jobs: list[dict[str, object]] = []

    async def enqueue_job(self, function: str, *args, **kwargs):
        self.jobs.append(
            {"function": function, "args": args, "kwargs": kwargs}
        )
        return None


def _monitor(
    user_id: uuid.UUID,
    *,
    due_at: datetime | None = None,
) -> Monitor:
    return Monitor(
        id=uuid.uuid7(),
        user_id=user_id,
        name="API",
        url="https://1.1.1.1/health",
        method="GET",
        expected_status=200,
        interval_seconds=60,
        timeout_seconds=10,
        is_active=True,
        status=MonitorStatus.pending,
        consecutive_failures=0,
        failure_threshold=2,
        last_status_code=None,
        last_latency_ms=None,
        last_error=None,
        last_checked_at=None,
        next_check_at=due_at or datetime.now(UTC),
    )


def _patch_session(monkeypatch, session):
    @asynccontextmanager
    async def fake_scope():
        yield session

    monkeypatch.setattr(tasks, "session_scope", fake_scope)


async def test_dispatch_due_checks_enqueues_jobs_and_advances_schedule(
    session, monkeypatch
):
    _patch_session(monkeypatch, session)
    user = UserModel(telegram_id=935_001, first_name="Worker")
    session.add(user)
    await session.flush()
    due_at = datetime.now(UTC) - timedelta(seconds=5)
    monitor = await MonitorRepository(DatabaseManager(session)).create(
        _monitor(user.id, due_at=due_at)
    )
    redis = FakeRedis()

    dispatched = await tasks.dispatch_due_checks({"redis": redis})
    assert len(dispatched) == 1
    assert dispatched[0]["monitor_id"] == str(monitor.id)
    assert len(redis.jobs) == 1
    job = redis.jobs[0]
    assert job["function"] == "probe_monitor"
    assert job["args"] == (str(monitor.id), due_at.isoformat())
    assert job["kwargs"]["_job_id"] == f"probe:{monitor.id}:{due_at.isoformat()}"

    refreshed = await MonitorRepository(DatabaseManager(session)).find_by_id(
        monitor.id
    )
    assert refreshed is not None
    assert refreshed.next_check_at > due_at
    assert await tasks.dispatch_due_checks({"redis": redis}) == []
    assert len(redis.jobs) == 1


async def test_probe_monitor_task_enqueues_alert_jobs(monkeypatch):
    opened_id = uuid.uuid7()
    resolved_id = uuid.uuid7()
    monitor_id = uuid.uuid7()

    @asynccontextmanager
    async def fake_scope():
        yield None

    monkeypatch.setattr(tasks, "session_scope", fake_scope)

    class FakeProbeService:
        async def probe_monitor(self, requested_id):
            assert requested_id == monitor_id
            return ProbeOutcome(
                monitor_id=monitor_id,
                monitor_status=MonitorStatus.operational,
                opened_incident_id=opened_id,
                resolved_incident_id=resolved_id,
            )

    monkeypatch.setattr(
        tasks,
        "build_probe_service",
        lambda manager, region: FakeProbeService(),
    )
    redis = FakeRedis()

    result = await tasks.probe_monitor(
        {"redis": redis}, str(monitor_id), "due"
    )
    assert result["status"] == "operational"
    assert result["opened_incident_id"] == str(opened_id)
    assert result["resolved_incident_id"] == str(resolved_id)
    assert [job["function"] for job in redis.jobs] == [
        "send_incident_alert",
        "send_incident_alert",
    ]
    assert redis.jobs[0]["args"] == (str(opened_id), "opened")
    assert redis.jobs[1]["args"] == (str(resolved_id), "resolved")


async def test_send_incident_alert_task_retries_retryable_errors(monkeypatch):
    @asynccontextmanager
    async def fake_scope():
        yield None

    monkeypatch.setattr(tasks, "session_scope", fake_scope)

    class FailingNotificationService:
        async def send_incident_alert(
            self, incident_id, event, *, update_id=None
        ):
            raise TelegramNotifyError(
                "busy", status_code=503, retry_after=3
            )

    monkeypatch.setattr(
        tasks,
        "build_notification_service",
        lambda manager: FailingNotificationService(),
    )
    incident_id = str(uuid.uuid7())

    with pytest.raises(Retry):
        await tasks.send_incident_alert({"job_try": 1}, incident_id, "opened")

    with pytest.raises(TelegramNotifyError):
        await tasks.send_incident_alert({"job_try": 5}, incident_id, "opened")


async def test_send_incident_alert_task_does_not_retry_non_retryable(monkeypatch):
    @asynccontextmanager
    async def fake_scope():
        yield None

    monkeypatch.setattr(tasks, "session_scope", fake_scope)

    class BadRequestNotificationService:
        async def send_incident_alert(
            self, incident_id, event, *, update_id=None
        ):
            raise TelegramNotifyError("bad request", status_code=400)

    monkeypatch.setattr(
        tasks,
        "build_notification_service",
        lambda manager: BadRequestNotificationService(),
    )

    with pytest.raises(TelegramNotifyError):
        await tasks.send_incident_alert(
            {"job_try": 1}, str(uuid.uuid7()), "opened"
        )


async def test_rollup_and_cleanup_checks_task_removes_old_rows(
    session, monkeypatch
):
    _patch_session(monkeypatch, session)
    user = UserModel(telegram_id=935_002, first_name="Worker")
    session.add(user)
    await session.flush()
    monitor = await MonitorRepository(DatabaseManager(session)).create(
        _monitor(user.id)
    )
    now = datetime.now(UTC)
    old_checked = now - timedelta(days=40)
    recent_checked = now - timedelta(days=1)
    session.add_all(
        [
            MonitorCheckModel(
                monitor_id=monitor.id,
                checked_at=old_checked,
                region="default",
                status_code=200,
                latency_ms=50,
                ok=True,
            ),
            MonitorCheckModel(
                monitor_id=monitor.id,
                checked_at=recent_checked,
                region="default",
                status_code=200,
                latency_ms=50,
                ok=True,
            ),
            MonitorStatsHourlyModel(
                monitor_id=monitor.id,
                bucket_start=now - timedelta(days=500),
                total_checks=1,
                successful_checks=1,
                avg_latency_ms=50,
                min_latency_ms=50,
                max_latency_ms=50,
            ),
            MonitorStatsHourlyModel(
                monitor_id=monitor.id,
                bucket_start=now - timedelta(days=1),
                total_checks=1,
                successful_checks=1,
                avg_latency_ms=50,
                min_latency_ms=50,
                max_latency_ms=50,
            ),
        ]
    )
    await session.flush()

    result = await tasks.rollup_and_cleanup_checks({})
    assert result == {"checks": 1, "stats": 1}

    from sqlalchemy import func, select

    remaining_checks = await session.scalar(
        select(func.count())
        .select_from(MonitorCheckModel)
        .where(MonitorCheckModel.monitor_id == monitor.id)
    )
    remaining_stats = await session.scalar(
        select(func.count())
        .select_from(MonitorStatsHourlyModel)
        .where(MonitorStatsHourlyModel.monitor_id == monitor.id)
    )
    assert remaining_checks == 1
    assert remaining_stats == 1


async def test_cleanup_expired_telegram_link_tokens_task(session, monkeypatch):
    _patch_session(monkeypatch, session)
    user = UserModel(telegram_id=935_003, first_name="Tokens")
    session.add(user)
    await session.flush()
    now = datetime.now(UTC)
    session.add_all(
        [
            TelegramLinkTokenModel(
                id=uuid.uuid7(),
                user_id=user.id,
                token_hash="a" * 64,
                expires_at=now - timedelta(minutes=1),
                created_at=now - timedelta(minutes=10),
            ),
            TelegramLinkTokenModel(
                id=uuid.uuid7(),
                user_id=user.id,
                token_hash="b" * 64,
                expires_at=now + timedelta(minutes=10),
                created_at=now,
            ),
        ]
    )
    await session.flush()

    result = await tasks.cleanup_expired_telegram_link_tokens({})
    assert result == {"tokens": 1}

    from sqlalchemy import select

    remaining = list(
        (
            await session.scalars(
                select(TelegramLinkTokenModel).where(
                    TelegramLinkTokenModel.user_id == user.id
                )
            )
        ).all()
    )
    assert len(remaining) == 1
    assert remaining[0].token_hash == "b" * 64
