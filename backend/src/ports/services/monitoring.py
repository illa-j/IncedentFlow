from abc import ABC, abstractmethod
from datetime import datetime
from uuid import UUID

from domain.entities.incident import (  # noqa: F401
    IncidentDetail,
    IncidentWithMonitor,
)
from domain.entities.monitor import (
    Monitor,
    MonitorCheck,
    MonitorStatsRange,
    MonitorView,
    ProbeOutcome,
    ProbeResult,
    ScheduledProbe,
)
from domain.entities.status_page import (
    PublicStatusPage,
    StatusPageWithMonitors,
)
from domain.enums import (
    IncidentSeverity,
    IncidentStatus,
    MonitorStatus,
)


class MonitorServiceInterface(ABC):
    @abstractmethod
    async def list_monitors(
        self,
        user_id: UUID,
        *,
        status: MonitorStatus | None = None,
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[MonitorView]: ...

    @abstractmethod
    async def create_monitor(self, user_id: UUID, **fields: object) -> Monitor: ...

    @abstractmethod
    async def get_monitor_view(
        self, user_id: UUID, monitor_id: UUID
    ) -> MonitorView: ...

    @abstractmethod
    async def get_monitor(
        self, user_id: UUID, monitor_id: UUID
    ) -> Monitor: ...

    @abstractmethod
    async def update_monitor(
        self, user_id: UUID, monitor_id: UUID, **fields: object
    ) -> Monitor: ...

    @abstractmethod
    async def delete_monitor(self, user_id: UUID, monitor_id: UUID) -> None: ...

    @abstractmethod
    async def request_check(
        self, user_id: UUID, monitor_id: UUID
    ) -> Monitor: ...

    @abstractmethod
    async def list_checks(
        self,
        user_id: UUID,
        monitor_id: UUID,
        *,
        range_key: str,
        limit: int,
    ) -> list[MonitorCheck]: ...

    @abstractmethod
    async def get_stats(
        self,
        user_id: UUID,
        monitor_id: UUID,
        *,
        range_key: str,
    ) -> MonitorStatsRange: ...


class IncidentServiceInterface(ABC):
    @abstractmethod
    async def list_incidents(
        self,
        user_id: UUID,
        *,
        status: IncidentStatus | None = None,
        severity: IncidentSeverity | None = None,
        monitor_id: UUID | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[IncidentWithMonitor]: ...

    @abstractmethod
    async def get_incident(
        self, user_id: UUID, incident_id: UUID
    ) -> IncidentDetail: ...

    @abstractmethod
    async def add_update(
        self,
        user_id: UUID,
        incident_id: UUID,
        *,
        message: str | None,
        status: IncidentStatus | None,
    ) -> IncidentDetail: ...

    @abstractmethod
    async def create_manual_incident(
        self,
        user_id: UUID,
        monitor_id: UUID,
        *,
        title: str | None,
        severity: IncidentSeverity,
        message: str | None,
    ) -> IncidentDetail: ...


class StatusPageServiceInterface(ABC):
    @abstractmethod
    async def list_pages(self, user_id: UUID) -> list[StatusPageWithMonitors]: ...

    @abstractmethod
    async def create_page(
        self,
        user_id: UUID,
        *,
        title: str,
        slug: str,
        description: str | None,
        is_public: bool,
    ) -> StatusPageWithMonitors: ...

    @abstractmethod
    async def get_page(
        self, user_id: UUID, page_id: UUID
    ) -> StatusPageWithMonitors: ...

    @abstractmethod
    async def update_page(
        self, user_id: UUID, page_id: UUID, **fields: object
    ) -> StatusPageWithMonitors: ...

    @abstractmethod
    async def delete_page(self, user_id: UUID, page_id: UUID) -> None: ...

    @abstractmethod
    async def attach_monitor(
        self, user_id: UUID, page_id: UUID, monitor_id: UUID
    ) -> None: ...

    @abstractmethod
    async def detach_monitor(
        self, user_id: UUID, page_id: UUID, monitor_id: UUID
    ) -> None: ...

    @abstractmethod
    async def get_public_page(self, slug: str) -> PublicStatusPage: ...


class ProbeServiceInterface(ABC):
    @abstractmethod
    async def probe_monitor(self, monitor_id: UUID) -> ProbeOutcome: ...


class MonitorSchedulerInterface(ABC):
    @abstractmethod
    async def claim_due(
        self, now: datetime, limit: int
    ) -> list[ScheduledProbe]: ...


class NotificationServiceInterface(ABC):
    @abstractmethod
    async def send_incident_alert(
        self,
        incident_id: UUID,
        event: str,
        *,
        dedup_key: str | None = None,
        update_id: UUID | None = None,
    ) -> str: ...


class TelegramNotifierInterface(ABC):
    @abstractmethod
    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        reply_markup: dict[str, object] | None = None,
    ) -> int | None: ...


class HttpProbeClientInterface(ABC):
    @abstractmethod
    async def probe(self, monitor: Monitor) -> ProbeResult: ...
