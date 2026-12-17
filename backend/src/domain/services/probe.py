import uuid
from datetime import UTC, datetime

from domain.entities.incident import Incident, IncidentUpdate
from domain.entities.monitor import (
    MonitorCheck,
    ProbeOutcome,
    ProbeResult,
    ScheduledProbe,
)
from domain.enums import (
    AuthorType,
    IncidentSeverity,
    IncidentSource,
    IncidentStatus,
    MonitorStatus,
)
from domain.exceptions import MonitorNotFoundError
from ports.repositories import (
    IncidentRepositoryInterface,
    MonitorCheckRepositoryInterface,
    MonitorRepositoryInterface,
    MonitorStatsRepositoryInterface,
)
from ports.services import (
    HttpProbeClientInterface,
    MonitorSchedulerInterface,
    ProbeServiceInterface,
)


class MonitorScheduler(MonitorSchedulerInterface):
    def __init__(self, monitor_repo: MonitorRepositoryInterface) -> None:
        self.monitor_repo = monitor_repo

    async def claim_due(
        self, now: datetime, limit: int
    ) -> list[ScheduledProbe]:
        return await self.monitor_repo.claim_due(now, limit)


class ProbeService(ProbeServiceInterface):
    def __init__(
        self,
        monitor_repo: MonitorRepositoryInterface,
        check_repo: MonitorCheckRepositoryInterface,
        stats_repo: MonitorStatsRepositoryInterface,
        incident_repo: IncidentRepositoryInterface,
        http_probe_client: HttpProbeClientInterface,
        *,
        region: str = "default",
    ) -> None:
        self.monitor_repo = monitor_repo
        self.check_repo = check_repo
        self.stats_repo = stats_repo
        self.incident_repo = incident_repo
        self.http_probe_client = http_probe_client
        self.region = region

    async def probe_monitor(self, monitor_id: uuid.UUID) -> ProbeOutcome:
        monitor = await self.monitor_repo.find_by_id(monitor_id)
        if monitor is None:
            raise MonitorNotFoundError
        if not monitor.is_active:
            return ProbeOutcome(
                monitor_id=monitor_id,
                monitor_status=monitor.status,
                skipped=True,
            )

        checked_at = datetime.now(UTC)
        result: ProbeResult = await self.http_probe_client.probe(monitor)
        error_message = None
        if not result.ok:
            error_message = result.error_message or result.error_code or "Check failed"
            error_message = error_message[:255]

        check = await self.check_repo.create(
            MonitorCheck(
                id=None,
                monitor_id=monitor.id,
                checked_at=checked_at,
                region=self.region,
                status_code=result.status_code,
                latency_ms=result.latency_ms,
                ok=result.ok,
                error_code=result.error_code,
                error_message=error_message,
            )
        )
        bucket_start = checked_at.replace(minute=0, second=0, microsecond=0)
        await self.stats_repo.upsert_hourly(
            monitor.id,
            bucket_start,
            ok=result.ok,
            latency_ms=result.latency_ms,
        )

        opened_incident_id: uuid.UUID | None = None
        resolved_incident_id: uuid.UUID | None = None

        if result.ok:
            new_status = MonitorStatus.operational
            consecutive_failures = 0
            open_incident = await self.incident_repo.find_open_probe_incident(
                monitor.id
            )
            if open_incident is not None:
                updated = await self.incident_repo.update_incident(
                    open_incident.id,
                    status=IncidentStatus.resolved,
                    resolved_at=checked_at,
                )
                if updated is not None:
                    await self.incident_repo.add_update(
                        IncidentUpdate(
                            id=uuid.uuid7(),
                            incident_id=open_incident.id,
                            status=IncidentStatus.resolved,
                            message="Monitor recovered.",
                            author_type=AuthorType.system,
                            author_id=None,
                            created_at=checked_at,
                        )
                    )
                    resolved_incident_id = open_incident.id
        else:
            consecutive_failures = monitor.consecutive_failures + 1
            if consecutive_failures >= monitor.failure_threshold:
                new_status = MonitorStatus.down
                open_incident = await self.incident_repo.find_open_probe_incident(
                    monitor.id
                )
                if open_incident is None:
                    incident = await self.incident_repo.create(
                        Incident(
                            id=uuid.uuid7(),
                            monitor_id=monitor.id,
                            title=f"{monitor.name} is down"[:255],
                            severity=IncidentSeverity.major,
                            status=IncidentStatus.investigating,
                            source=IncidentSource.probe,
                            started_at=checked_at,
                            resolved_at=None,
                        )
                    )
                    opened_incident_id = incident.id
                    await self.incident_repo.add_update(
                        IncidentUpdate(
                            id=uuid.uuid7(),
                            incident_id=incident.id,
                            status=IncidentStatus.investigating,
                            message=(
                                "Monitor detected as down: "
                                f"{error_message or 'check failed'}"
                            )[:2000],
                            author_type=AuthorType.system,
                            author_id=None,
                            created_at=checked_at,
                        )
                    )
            else:
                new_status = MonitorStatus.degraded

        await self.monitor_repo.update_by_id(
            monitor.id,
            status=new_status,
            consecutive_failures=consecutive_failures,
            last_status_code=result.status_code,
            last_latency_ms=result.latency_ms,
            last_error=error_message,
            last_checked_at=checked_at,
        )

        return ProbeOutcome(
            monitor_id=monitor.id,
            monitor_status=new_status,
            check_id=check.id,
            opened_incident_id=opened_incident_id,
            resolved_incident_id=resolved_incident_id,
        )
