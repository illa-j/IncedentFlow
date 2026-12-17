from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from adapters.settings import settings

_DATABASE_URL = settings.DATABASE_SETTINGS.DATABASE_URL


def _engine_options() -> dict:
    return {
        "pool_pre_ping": True,
        "pool_size": settings.DATABASE_SETTINGS.DB_POOL_SIZE,
        "max_overflow": settings.DATABASE_SETTINGS.DB_MAX_OVERFLOW,
        "pool_recycle": 1800,
        "pool_timeout": 30,
    }


_engine = create_async_engine(_DATABASE_URL, **_engine_options())
_async_session = async_sessionmaker(_engine, expire_on_commit=False)


async def get_async_db() -> AsyncGenerator[AsyncSession]:
    async with _async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


@asynccontextmanager
async def session_scope() -> AsyncGenerator[AsyncSession]:
    async with _async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


async def dispose_engine() -> None:
    await _engine.dispose()
