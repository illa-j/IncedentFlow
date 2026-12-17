# The settings singleton is created at import time, so the test environment must
# be ready before any adapter module is imported.
# ruff: noqa: E402
from __future__ import annotations

import os

# PostgreSQL is the only supported database. Tests create isolated temporary
# databases inside this server; the role needs CREATEDB privileges.
TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://postgres:postgres@127.0.0.1:5432/postgres",
)

TEST_ENV = {
    "APP_ENV": "development",
    "DATABASE_URL": TEST_DATABASE_URL,
    "ADMIN_USERNAME": "admin",
    "ADMIN_PASSWORD": "TestsAdmin1!",
    "JWT_ALGORITHM": "HS256",
    "ACCESS_KEY_TIMEDELTA_MINUTES": "60",
    "REFRESH_KEY_TIMEDELTA_MINUTES": "10080",
    "SECRET_KEY_ACCESS": "test-access-secret-that-is-long-enough-32",
    "SECRET_KEY_REFRESH": "test-refresh-secret-that-is-long-enough-32",
    "COOKIE_DOMAIN": "",
    "COOKIE_SAMESITE": "lax",
    "COOKIE_SECURE": "false",
    "CORS_ALLOWED_ORIGINS": "",
    "CSRF_ENABLED": "true",
    "SECURITY_ENABLED": "true",
    "SECURITY_PASSIVE_MODE": "false",
    "SECURITY_RATE_LIMIT": "1000000",
    "SECURITY_RATE_LIMIT_WINDOW": "60",
    "SECURITY_AUTO_BAN_THRESHOLD": "1000000",
    "SECURITY_AUTO_BAN_DURATION": "3600",
    "SECURITY_ENFORCE_HTTPS": "false",
    "SECURITY_BLOCKED_USER_AGENTS": "",
    "SECURITY_TRUSTED_PROXIES": "",
    "SECURITY_PENETRATION_DETECTION": "false",
    "SECURITY_EXCLUDED_DETECTION_HEADERS": "x-forwarded-for,x-real-ip,referer",
    "SECURITY_EXCLUDED_SEMANTIC_DETECTION_HEADERS": "referer",
    "SECURITY_EXCLUDE_PATHS": "/docs,/redoc,/openapi.json,/health",
    "SECURITY_REDIS_URL": "",
    "SECURITY_REDIS_PREFIX": "incidentflow:guard:test",
    "SECURITY_REDIS_FAIL_OPEN": "true",
    "BOT_TOKEN": "123456:TESTBOTTOKEN",
    "BOT_USERNAME": "incidentflow_test_bot",
    "GOOGLE_CLIENT_ID": "",
}
for _key, _value in TEST_ENV.items():
    os.environ[_key] = _value

import asyncio
import itertools
import uuid
from pathlib import Path

import httpx
import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import text
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from adapters.api.main import app
from adapters.database.seed import seed_admin
from adapters.database.session import get_async_db

BACKEND_ROOT = Path(__file__).resolve().parents[1]


def _url_for_database(database: str) -> str:
    return make_url(TEST_DATABASE_URL).set(database=database).render_as_string(
        hide_password=False
    )


async def _admin_sql(statement: str) -> None:
    admin_engine = create_async_engine(
        TEST_DATABASE_URL,
        isolation_level="AUTOCOMMIT",
        poolclass=NullPool,
    )
    try:
        async with admin_engine.connect() as connection:
            await connection.execute(text(statement))
    finally:
        await admin_engine.dispose()


@pytest.fixture
async def db_engine():
    db_name = f"incidentflow_test_{uuid.uuid4().hex[:16]}"
    try:
        await _admin_sql(f'CREATE DATABASE "{db_name}"')
    except Exception as exc:
        raise RuntimeError(
            "Tests require PostgreSQL. Set TEST_DATABASE_URL to a PostgreSQL URL "
            "whose user can create temporary databases "
            "(default: postgresql+asyncpg://postgres:postgres@127.0.0.1:5432/postgres)."
        ) from exc

    db_url = _url_for_database(db_name)
    try:
        alembic_config = Config(str(BACKEND_ROOT / "alembic.ini"))
        alembic_config.attributes["configure_logger"] = False
        alembic_config.set_main_option("sqlalchemy.url", db_url)
        await asyncio.to_thread(command.upgrade, alembic_config, "head")

        engine = create_async_engine(db_url, pool_pre_ping=True)
        try:
            yield engine
        finally:
            await engine.dispose()
    finally:
        await _admin_sql(f'DROP DATABASE IF EXISTS "{db_name}" WITH (FORCE)')


@pytest.fixture
async def session(db_engine):
    factory = async_sessionmaker(db_engine, expire_on_commit=False)
    async with factory() as db:
        await seed_admin(db)
        await db.commit()
        yield db


_client_counter = itertools.count(1)


@pytest.fixture
async def client_factory(session):
    clients: list[httpx.AsyncClient] = []

    async def override_get_async_db():
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise

    app.dependency_overrides[get_async_db] = override_get_async_db

    def make() -> httpx.AsyncClient:
        # Each test client gets its own source IP so fastapi-guard's in-memory
        # rate-limit counters do not leak between tests that share 127.0.0.1.
        index = next(_client_counter)
        host = f"10.0.{index // 254}.{index % 254 + 1}"
        client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app, client=(host, 12345)),
            base_url="http://testserver",
        )
        clients.append(client)
        return client

    yield make

    for client in clients:
        await client.aclose()
    app.dependency_overrides.clear()


@pytest.fixture
async def client(client_factory):
    return client_factory()


@pytest.fixture
async def second_client(client_factory):
    return client_factory()
