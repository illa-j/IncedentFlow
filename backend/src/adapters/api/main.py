import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from guard import SecurityMiddleware
from sqlalchemy import text

from adapters.api.errors import register_exception_handlers
from adapters.api.middlewares import (
    CachePolicyMiddleware,
    CSRFMiddleware,
    TrailingSlashMiddleware,
)
from adapters.api.routes import (
    admin_catalog_router,
    admin_dashboard_router,
    admin_payments_router,
    admin_router,
    admin_users_router,
    billing_router,
    config_router,
    incidents_router,
    monitor_incidents_router,
    monitors_router,
    public_status_router,
    status_pages_router,
    telegram_router,
    user_router,
)
from adapters.api.security.guard import configure_guard_logging, security_decorator
from adapters.api.security.rate_limits import apply_rate_limits
from adapters.api.security.shared_state import close_redis, get_redis
from adapters.database.seed import seed_admin
from adapters.database.session import dispose_engine, session_scope
from adapters.settings import settings

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    async with session_scope() as db:
        await seed_admin(db)

    try:
        yield
    finally:
        await close_redis()
        await dispose_engine()


def create_app() -> FastAPI:
    configure_guard_logging()
    is_production = settings.APP_ENV == "production"
    app = FastAPI(
        title="IncidentFlow API",
        version="1.0.0",
        lifespan=lifespan,
        docs_url=None if is_production else "/docs",
        redoc_url=None if is_production else "/redoc",
        openapi_url=None if is_production else "/openapi.json",
    )

    if settings.WEB_SETTINGS.CSRF_ENABLED:
        app.add_middleware(CSRFMiddleware)

    if settings.SECURITY_SETTINGS.SECURITY_ENABLED:
        app.state.guard_decorator = security_decorator
        app.add_middleware(SecurityMiddleware, config=security_decorator.config)

    origins = settings.WEB_SETTINGS.cors_allowed_origins
    if origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=origins,
            allow_credentials=True,
            allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
            allow_headers=[
                "Authorization",
                "Content-Type",
                settings.WEB_SETTINGS.CSRF_HEADER_NAME,
            ],
        )

    # Keep this last: it must wrap every response, including CSRF/CORS errors.
    app.add_middleware(CachePolicyMiddleware)

    app.include_router(admin_router)
    app.include_router(admin_dashboard_router)
    app.include_router(admin_users_router)
    app.include_router(admin_payments_router)
    app.include_router(admin_catalog_router)
    app.include_router(user_router)
    app.include_router(monitors_router)
    app.include_router(monitor_incidents_router)
    app.include_router(incidents_router)
    app.include_router(status_pages_router)
    app.include_router(public_status_router)
    app.include_router(telegram_router)
    app.include_router(billing_router)
    app.include_router(config_router)

    if settings.SECURITY_SETTINGS.SECURITY_ENABLED:
        apply_rate_limits(app)

    register_exception_handlers(app)

    @app.get("/health", include_in_schema=False)
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/health/ready", include_in_schema=False)
    async def readiness() -> JSONResponse:
        try:
            async with session_scope() as db:
                await db.execute(text("SELECT 1"))
            redis = get_redis()
            if redis is not None:
                await redis.ping()
        except Exception:
            logger.exception("Readiness check failed")
            return JSONResponse(
                status_code=503, content={"status": "not ready"}
            )
        return JSONResponse(content={"status": "ready"})

    slash_paths = frozenset(
        path
        for path in app.openapi().get("paths", {})
        if path.endswith("/") and "{" not in path
    )
    app.add_middleware(TrailingSlashMiddleware, paths=slash_paths)

    logger.info(
        "Application configured: env=%s workers=%s",
        settings.APP_ENV,
        settings.WEB_WORKERS,
    )

    return app


app = create_app()
