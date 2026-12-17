from abc import ABC, abstractmethod
from uuid import UUID

from domain.entities.incident import Incident, IncidentUpdate
from domain.enums import IncidentSeverity, IncidentStatus


class IncidentRepositoryInterface(ABC):
    @abstractmethod
    async def create(self, incident: Incident) -> Incident: ...

    @abstractmethod
    async def find_by_id(self, incident_id: UUID) -> Incident | None: ...

    @abstractmethod
    async def find_for_user(
        self, incident_id: UUID, user_id: UUID
    ) -> Incident | None: ...

    @abstractmethod
    async def find_open_probe_incident(
        self, monitor_id: UUID
    ) -> Incident | None: ...

    @abstractmethod
    async def list_for_user(
        self,
        user_id: UUID,
        *,
        status: IncidentStatus | None = None,
        severity: IncidentSeverity | None = None,
        monitor_id: UUID | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[Incident]: ...

    @abstractmethod
    async def list_open_for_monitors(
        self, monitor_ids: set[UUID]
    ) -> list[Incident]: ...

    @abstractmethod
    async def update_incident(
        self, incident_id: UUID, **fields: object
    ) -> Incident | None: ...

    @abstractmethod
    async def add_update(self, update: IncidentUpdate) -> IncidentUpdate: ...

    @abstractmethod
    async def list_updates(self, incident_id: UUID) -> list[IncidentUpdate]: ...

    @abstractmethod
    async def find_update_by_id(
        self, update_id: UUID
    ) -> IncidentUpdate | None: ...


class NotificationDeliveryRepositoryInterface(ABC):
    @abstractmethod
    async def exists(self, dedup_key: str) -> bool: ...

    @abstractmethod
    async def create(
        self, incident_id: UUID, dedup_key: str, event: str
    ) -> None: ...
