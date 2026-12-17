from __future__ import annotations

from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from adapters.database.database_manager import DatabaseManager
from adapters.database.session import get_async_db
from adapters.wiring import (
    build_billing_service,
    build_incident_service,
    build_monitor_service,
    build_status_page_service,
    build_telegram_link_service,
)
from domain.services import (
    BillingService,
    IncidentService,
    MonitorService,
    StatusPageService,
    TelegramLinkService,
)


async def get_monitor_service(
    db: AsyncSession = Depends(get_async_db),
) -> MonitorService:
    return build_monitor_service(DatabaseManager(db))


async def get_incident_service(
    db: AsyncSession = Depends(get_async_db),
) -> IncidentService:
    return build_incident_service(DatabaseManager(db))


async def get_status_page_service(
    db: AsyncSession = Depends(get_async_db),
) -> StatusPageService:
    return build_status_page_service(DatabaseManager(db))


async def get_telegram_link_service(
    db: AsyncSession = Depends(get_async_db),
) -> TelegramLinkService:
    return build_telegram_link_service(DatabaseManager(db))


async def get_billing_service(
    db: AsyncSession = Depends(get_async_db),
) -> BillingService:
    return build_billing_service(DatabaseManager(db))


MonitorServiceDep = Annotated[MonitorService, Depends(get_monitor_service)]
IncidentServiceDep = Annotated[IncidentService, Depends(get_incident_service)]
StatusPageServiceDep = Annotated[
    StatusPageService, Depends(get_status_page_service)
]
TelegramLinkServiceDep = Annotated[
    TelegramLinkService, Depends(get_telegram_link_service)
]
BillingServiceDep = Annotated[BillingService, Depends(get_billing_service)]
