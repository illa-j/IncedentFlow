from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from domain.entities.admin import AdminAuditLog
from ports.repositories.admin_audit import AdminAuditRepositoryInterface


class AdminAuditService:
    def __init__(self, repo: AdminAuditRepositoryInterface) -> None:
        self.repo = repo

    async def record(
        self,
        *,
        actor: dict[str, Any],
        action: str,
        target_type: str | None = None,
        target_id: str | None = None,
        payload: dict[str, Any] | None = None,
        ip_address: str | None = None,
    ) -> AdminAuditLog:
        admin_id: UUID | None = None
        raw_admin_id = actor.get("admin_id")
        if raw_admin_id:
            try:
                admin_id = UUID(str(raw_admin_id))
            except ValueError:
                admin_id = None
        username = str(actor.get("sub") or "unknown")
        return await self.repo.create(
            AdminAuditLog(
                id=uuid.uuid7(),
                admin_id=admin_id,
                admin_username=username,
                action=action,
                target_type=target_type,
                target_id=target_id,
                payload=payload,
                ip_address=ip_address,
                created_at=datetime.now(UTC),
            )
        )

    async def list_entries(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        admin_username: str | None = None,
        action: str | None = None,
        target_type: str | None = None,
        target_id: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> tuple[list[AdminAuditLog], int]:
        entries = await self.repo.list_entries(
            skip=skip,
            limit=limit,
            admin_username=admin_username,
            action=action,
            target_type=target_type,
            target_id=target_id,
            date_from=date_from,
            date_to=date_to,
        )
        total = await self.repo.count_entries(
            admin_username=admin_username,
            action=action,
            target_type=target_type,
            target_id=target_id,
            date_from=date_from,
            date_to=date_to,
        )
        return entries, total
