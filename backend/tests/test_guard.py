import httpx
from fastapi import FastAPI
from guard import SecurityConfig, SecurityMiddleware

from adapters.api.main import app
from adapters.api.security.guard import build_security_config, security_decorator
from adapters.api.security.rate_limits import RATE_LIMITS, apply_rate_limits
from adapters.settings import settings


def _effective_routes():
    for route in app.router.routes:
        candidates = getattr(route, "effective_candidates", None)
        if callable(candidates):
            yield from candidates()
        elif str(getattr(route, "path", "")).startswith(
            (
                "/users",
                "/admin",
                "/config",
                "/monitors",
                "/incidents",
                "/status-pages",
                "/public",
                "/telegram",
                "/billing",
            )
        ):
            yield route


def test_guard_config_uses_security_settings():
    config = build_security_config()

    assert config.rate_limit == settings.SECURITY_SETTINGS.SECURITY_RATE_LIMIT
    assert (
        config.rate_limit_window
        == settings.SECURITY_SETTINGS.SECURITY_RATE_LIMIT_WINDOW
    )
    assert config.enable_rate_limiting is True
    assert config.enable_ip_banning is True
    assert config.enable_redis is False
    assert config.enable_cors is False
    assert config.trust_x_forwarded_proto is True
    assert "/health" in config.exclude_paths
    assert "x-forwarded-for" in config.excluded_detection_headers
    assert "referer" in config.excluded_semantic_detection_headers


def test_guard_middleware_is_registered():
    assert any(
        middleware.cls is SecurityMiddleware for middleware in app.user_middleware
    )
    assert app.state.guard_decorator is not None


def test_every_api_route_has_a_central_rate_limit():
    routes = [
        route
        for route in _effective_routes()
        if str(getattr(route, "path", "")).startswith(
            (
                "/users",
                "/admin",
                "/config",
                "/monitors",
                "/incidents",
                "/status-pages",
                "/public",
                "/telegram",
                "/billing",
            )
        )
    ]

    actual = {
        (method, route.path)
        for route in routes
        for method in (route.methods or ())
    }
    assert actual == set(RATE_LIMITS)

    for route in routes:
        route_id = getattr(route.endpoint, "_guard_route_id", None)
        assert route_id, route.path
        route_config = security_decorator.get_route_config(route_id)
        assert route_config is not None, route.path
        for method in route.methods or ():
            limit = RATE_LIMITS[(method, route.path)]
            assert route_config.rate_limit == limit.requests
            assert route_config.rate_limit_window == limit.window


def test_monitor_url_routes_exclude_url_from_suspicious_detection():
    routes = [
        route
        for route in _effective_routes()
        if getattr(route, "path", None) in {"/monitors", "/monitors/{monitor_id}"}
        and getattr(route, "methods", set()) & {"POST", "PATCH"}
    ]
    assert len(routes) == 2
    for route in routes:
        route_id = getattr(route.endpoint, "_guard_route_id", None)
        assert route_id, route.path
        route_config = security_decorator.get_route_config(route_id)
        assert route_config is not None
        assert route_config.excluded_detection_body_fields == {"url"}


async def test_apply_rate_limits_uses_central_config():
    limited_app = FastAPI()

    @limited_app.post("/admin/login/")
    async def limited() -> dict[str, bool]:
        return {"ok": True}

    apply_rate_limits(limited_app)
    limited_app.state.guard_decorator = security_decorator
    limited_app.add_middleware(
        SecurityMiddleware, config=security_decorator.config
    )

    limit = RATE_LIMITS[("POST", "/admin/login/")]
    transport = httpx.ASGITransport(
        app=limited_app, client=("198.51.100.77", 12345)
    )
    async with httpx.AsyncClient(
        transport=transport, base_url="http://guarded-test"
    ) as client:
        for _ in range(limit.requests):
            assert (await client.post("/admin/login/")).status_code == 200
        blocked = await client.post("/admin/login/")

    assert blocked.status_code == 429


async def test_actual_api_route_uses_central_limit(client):
    limit = RATE_LIMITS[("POST", "/users/logout/")]

    for _ in range(limit.requests):
        assert (await client.post("/users/logout/")).status_code == 204
    blocked = await client.post("/users/logout/")

    assert blocked.status_code == 429


async def test_guard_rate_limit_returns_429():
    limited_app = FastAPI()

    @limited_app.get("/ping")
    async def ping() -> dict[str, bool]:
        return {"ok": True}

    limited_app.add_middleware(
        SecurityMiddleware,
        config=SecurityConfig(
            enable_redis=False,
            redis_url=None,
            rate_limit=1,
            rate_limit_window=60,
            enable_penetration_detection=False,
            trusted_proxies=(),
        ),
    )

    transport = httpx.ASGITransport(
        app=limited_app, client=("203.0.113.250", 12345)
    )
    async with httpx.AsyncClient(transport=transport, base_url="http://guard-test") as client:
        assert (await client.get("/ping")).status_code == 200
        blocked = await client.get("/ping")

    assert blocked.status_code == 429
    assert blocked.headers["retry-after"] == "60"
