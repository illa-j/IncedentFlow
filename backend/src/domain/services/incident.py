import uuid
from datetime import UTC, datetime

from domain.entities.incident import (
    Incident,
    IncidentDetail,
    IncidentUpdate,
    IncidentWithMonitor,
)
from domain.entities.monitor import Monitor
from domain.enums import (
    AuthorType,
    IncidentSeverity,
    IncidentSource,
    IncidentStatus,
)
from domain.exceptions import (
    IncidentAlreadyResolvedError,
    IncidentNotFoundError,
    MonitorNotFoundError,
    ValidationError,
)
from ports.repositories import (
    IncidentRepositoryInterface,
    MonitorRepositoryInterface,
)
from ports.services import IncidentServiceInterface


class IncidentService(IncidentServiceInterface):
    def __init__(
        self,
        incident_repo: IncidentRepositoryInterface,
        monitor_repo: MonitorRepositoryInterface,
    ) -> None:
        self.incident_repo = incident_repo
        self.monitor_repo = monitor_repo

    async def _owned_incident(
        self, user_id: uuid.UUID, incident_id: uuid.UUID
    ) -> tuple[Incident, Monitor]:
        incident = await self.incident_repo.find_for_user(incident_id, user_id)
        if incident is None:
            raise IncidentNotFoundError
        monitor = await self.monitor_repo.find_by_id(incident.monitor_id)
        if monitor is None:
            raise IncidentNotFoundError
        return incident, monitor

    async def list_incidents(
        self,
        user_id: uuid.UUID,
        *,
        status: IncidentStatus | None = None,
        severity: IncidentSeverity | None = None,
        monitor_id: uuid.UUID | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[IncidentWithMonitor]:
        incidents = await self.incident_repo.list_for_user(
            user_id,
            status=status,
            severity=severity,
            monitor_id=monitor_id,
            skip=skip,
            limit=limit,
        )
        monitors = await self.monitor_repo.find_by_ids(
            {incident.monitor_id for incident in incidents}
        )
        monitors_by_id = {monitor.id: monitor for monitor in monitors}
        result: list[IncidentWithMonitor] = []
        for incident in incidents:
            monitor = monitors_by_id.get(incident.monitor_id)
            if monitor is not None:
                result.append(
                    IncidentWithMonitor(incident=incident, monitor=monitor)
                )
        return result

    async def get_incident(
        self, user_id: uuid.UUID, incident_id: uuid.UUID
    ) -> IncidentDetail:
        incident, monitor = await self._owned_incident(user_id, incident_id)
        updates = await self.incident_repo.list_updates(incident_id)
        return IncidentDetail(
            incident=incident, monitor=monitor, updates=updates
        )

    async def add_update(
        self,
        user_id: uuid.UUID,
        incident_id: uuid.UUID,
        *,
        message: str | None,
        status: IncidentStatus | None,
    ) -> IncidentDetail:
        incident, monitor = await self._owned_incident(user_id, incident_id)
        if message is None and status is None:
            raise ValidationError(
                "message", "Provide a message or an incident status."
            )
        if status is not None and incident.status == IncidentStatus.resolved:
            raise IncidentAlreadyResolvedError

        now = datetime.now(UTC)
        update_fields: dict[str, object] = {}
        if status is not None:
            update_fields["status"] = status
            if status == IncidentStatus.resolved:
                update_fields["resolved_at"] = now

        if update_fields:
            updated = await self.incident_repo.update_incident(
                incident_id, **update_fields
            )
            if updated is None:
                raise IncidentNotFoundError
            incident = updated

        if message is not None:
            message_text = message.strip()
            if not message_text:
                raise ValidationError("message", "Message cannot be empty.")
        elif status is not None:
            message_text = f"Status changed to {status}."
        else:
            message_text = ""
        if len(message_text) > 2000:
            raise ValidationError(
                "message", "Message must not exceed 2000 characters."
            )

        update = await self.incident_repo.add_update(
            IncidentUpdate(
                id=uuid.uuid7(),
                incident_id=incident.id,
                status=status,
                message=message_text,
                author_type=AuthorType.user,
                author_id=user_id,
                created_at=now,
            )
        )
        updates = await self.incident_repo.list_updates(incident.id)
        if not updates:
            updates = [update]
        return IncidentDetail(
            incident=incident, monitor=monitor, updates=updates
        )

    async def create_manual_incident(
        self,
        user_id: uuid.UUID,
        monitor_id: uuid.UUID,
        *,
        title: str | None,
        severity: IncidentSeverity,
        message: str | None,
    ) -> IncidentDetail:
        monitor = await self.monitor_repo.find_by_user_and_id(
            user_id, monitor_id
        )
        if monitor is None:
            raise MonitorNotFoundError

        now = datetime.now(UTC)
        incident_title = (
            title.strip() if title and title.strip() else f"{monitor.name} incident"
        )
        if len(incident_title) > 255:
            raise ValidationError(
                "title", "Title must not exceed 255 characters."
            )
        incident = await self.incident_repo.create(
            Incident(
                id=uuid.uuid7(),
                monitor_id=monitor.id,
                title=incident_title,
                severity=severity,
                status=IncidentStatus.investigating,
                source=IncidentSource.manual,
                started_at=now,
                resolved_at=None,
            )
        )

        message_text = (
            message.strip()
            if message is not None and message.strip()
            else "Incident opened manually."
        )
        if len(message_text) > 2000:
            raise ValidationError(
                "message", "Message must not exceed 2000 characters."
            )
        update = await self.incident_repo.add_update(
            IncidentUpdate(
                id=uuid.uuid7(),
                incident_id=incident.id,
                status=IncidentStatus.investigating,
                message=message_text,
                author_type=AuthorType.user,
                author_id=user_id,
                created_at=now,
            )
        )
        return IncidentDetail(
            incident=incident, monitor=monitor, updates=[update]
        )
