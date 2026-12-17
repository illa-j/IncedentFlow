from __future__ import annotations

from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from adapters.api.security.replay_guard import InMemoryReplayGuard
from adapters.database.database_manager import DatabaseManager
from adapters.database.repositories import (
    AdminAuditRepository,
    AdminCatalogRepository,
    AdminDashboardRepository,
    AdminRefreshTokenRepository,
    AdminRepository,
    MonitorRepository,
    StatusPageRepository,
    TelegramChatRepository,
    UserRefreshTokenRepository,
    UserRepository,
    UserSubscriptionRepository,
)
from adapters.database.session import get_async_db
from adapters.passwords import Argon2PasswordHasher
from adapters.tokens import JwtProvider
from domain.services import (
    AdminAuditService,
    AdminCatalogService,
    AdminDashboardService,
    AdminService,
    AdminUserService,
    UserService,
)

_replay_guard = InMemoryReplayGuard()


async def get_admin_service(
    db: AsyncSession = Depends(get_async_db),
) -> AdminService:
    manager = DatabaseManager(db)
    return AdminService(
        AdminRepository(manager),
        AdminRefreshTokenRepository(manager),
        JwtProvider(),
        Argon2PasswordHasher(),
    )


async def get_admin_user_service(
    db: AsyncSession = Depends(get_async_db),
) -> AdminUserService:
    manager = DatabaseManager(db)
    return AdminUserService(
        UserRepository(manager),
        UserRefreshTokenRepository(manager),
        UserSubscriptionRepository(manager),
        MonitorRepository(manager),
        StatusPageRepository(manager),
        TelegramChatRepository(manager),
    )


async def get_admin_audit_service(
    db: AsyncSession = Depends(get_async_db),
) -> AdminAuditService:
    return AdminAuditService(AdminAuditRepository(DatabaseManager(db)))


async def get_admin_dashboard_service(
    db: AsyncSession = Depends(get_async_db),
) -> AdminDashboardService:
    return AdminDashboardService(AdminDashboardRepository(DatabaseManager(db)))


async def get_admin_catalog_service(
    db: AsyncSession = Depends(get_async_db),
) -> AdminCatalogService:
    return AdminCatalogService(AdminCatalogRepository(DatabaseManager(db)))


async def get_user_service(
    db: AsyncSession = Depends(get_async_db),
) -> UserService:
    manager = DatabaseManager(db)
    return UserService(
        UserRepository(manager),
        JwtProvider(),
        UserRefreshTokenRepository(manager),
        telegram_replay_guard=_replay_guard.claim,
    )


AdminServiceDep = Annotated[AdminService, Depends(get_admin_service)]
AdminUserServiceDep = Annotated[AdminUserService, Depends(get_admin_user_service)]
AdminAuditServiceDep = Annotated[
    AdminAuditService, Depends(get_admin_audit_service)
]
AdminDashboardServiceDep = Annotated[
    AdminDashboardService, Depends(get_admin_dashboard_service)
]
AdminCatalogServiceDep = Annotated[
    AdminCatalogService, Depends(get_admin_catalog_service)
]
UserServiceDep = Annotated[UserService, Depends(get_user_service)]

