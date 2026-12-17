from abc import ABC, abstractmethod
from datetime import datetime
from uuid import UUID

from domain.entities.monitor import (
    Monitor,
    MonitorCheck,
    MonitorStatsHourly,
    MonitorStatsSummary,
    ScheduledProbe,
)
from domain.enums import MonitorStatus


class MonitorRepositoryInterface(ABC):
    @abstractmethod
    async def create(self, monitor: Monitor) -> Monitor: ...

    @abstractmethod
    async def find_by_id(self, monitor_id: UUID) -> Monitor | None: ...

    @abstractmethod
    async def find_by_user_and_id(
        self, user_id: UUID, monitor_id: UUID
    ) -> Monitor | None: ...

    @abstractmethod
    async def find_by_ids(self, monitor_ids: set[UUID]) -> list[Monitor]: ...

    @abstractmethod
    async def list_by_user(
        self,
        user_id: UUID,
        *,
        status: MonitorStatus | None = None,
        search: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[Monitor]: ...

    @abstractmethod
    async def update_by_id(
        self, monitor_id: UUID, **fields: object
    ) -> Monitor | None: ...

    @abstractmethod
    async def delete_by_id(self, monitor_id: UUID) -> bool: ...

    @abstractmethod
    async def count_by_user_ids(
        self, user_ids: set[UUID]
    ) -> dict[UUID, int]: ...

    @abstractmethod
    async def claim_due(
        self, now: datetime, limit: int
    ) -> list[ScheduledProbe]: ...


class MonitorCheckRepositoryInterface(ABC):
    @abstractmethod
    async def create(self, check: MonitorCheck) -> MonitorCheck: ...

    @abstractmethod
    async def list_by_monitor(
        self,
        monitor_id: UUID,
        *,
        since: datetime | None = None,
        limit: int = 200,
    ) -> list[MonitorCheck]: ...

    @abstractmethod
    async def delete_older_than(self, cutoff: datetime) -> int: ...


class MonitorStatsRepositoryInterface(ABC):
    @abstractmethod
    async def upsert_hourly(
        self,
        monitor_id: UUID,
        bucket_start: datetime,
        *,
        ok: bool,
        latency_ms: int | None,
    ) -> None: ...

    @abstractmethod
    async def list_range(
        self, monitor_id: UUID, start: datetime, end: datetime
    ) -> list[MonitorStatsHourly]: ...

    @abstractmethod
    async def summaries_for_monitors(
        self,
        monitor_ids: set[UUID],
        *,
        start: datetime,
        end: datetime,
    ) -> dict[UUID, MonitorStatsSummary]: ...

    @abstractmethod
    async def delete_older_than(self, cutoff: datetime) -> int: ...
