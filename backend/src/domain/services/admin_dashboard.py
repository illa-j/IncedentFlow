from __future__ import annotations

from datetime import UTC, datetime

from domain.entities.admin import AdminOverview
from ports.repositories.admin_audit import AdminDashboardRepositoryInterface


class AdminDashboardService:
    def __init__(self, repo: AdminDashboardRepositoryInterface) -> None:
        self.repo = repo

    async def get_overview(self) -> AdminOverview:
        return await self.repo.get_overview(datetime.now(UTC))
