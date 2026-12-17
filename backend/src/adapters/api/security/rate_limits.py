"""Per-endpoint rate limits in one place.

The table is keyed by ``(METHOD, route path)``. ``apply_rate_limits`` walks the
registered FastAPI routes in ``create_app()`` and attaches the configured limit
to each endpoint, so route files do not carry rate-limit numbers or decorators.

Routes without an entry fall back to the global ``SECURITY_RATE_LIMIT`` from
``SecuritySettings``.
"""

from collections.abc import Iterator
from dataclasses import dataclass

from fastapi import FastAPI

from adapters.api.security.guard import security_decorator


@dataclass(frozen=True, slots=True)
class RateLimit:
    """A limit of ``requests`` per ``window`` seconds."""

    requests: int
    window: int

    def __post_init__(self) -> None:
        if self.requests < 1:
            raise ValueError("RateLimit.requests must be >= 1")
        if self.window < 1:
            raise ValueError("RateLimit.window must be >= 1")


RATE_LIMITS: dict[tuple[str, str], RateLimit] = {
    # --- User authentication -------------------------------------------------
    ("POST", "/users/login/"): RateLimit(30, 60),
    ("POST", "/users/login/miniapp/"): RateLimit(30, 60),
    ("POST", "/users/login/google/"): RateLimit(30, 60),
    ("POST", "/users/refresh/"): RateLimit(60, 60),
    ("POST", "/users/logout/"): RateLimit(30, 60),
    # --- User account --------------------------------------------------------
    ("GET", "/users/me/"): RateLimit(120, 60),
    ("DELETE", "/users/me/"): RateLimit(5, 3600),
    ("POST", "/users/me/google/"): RateLimit(10, 60),
    ("DELETE", "/users/me/google/"): RateLimit(10, 60),
    ("POST", "/users/me/telegram/"): RateLimit(10, 60),
    ("DELETE", "/users/me/telegram/"): RateLimit(10, 60),
    # --- Admin authentication ------------------------------------------------
    ("POST", "/admin/login/"): RateLimit(10, 60),
    ("POST", "/admin/refresh/"): RateLimit(60, 60),
    ("POST", "/admin/logout/"): RateLimit(30, 60),
    ("PATCH", "/admin/change-password/"): RateLimit(5, 300),
    ("POST", "/admin/billing/refund"): RateLimit(10, 60),
    # --- Admin dashboard / audit / catalog -----------------------------------
    ("GET", "/admin/overview"): RateLimit(120, 60),
    ("GET", "/admin/system"): RateLimit(120, 60),
    ("GET", "/admin/audit"): RateLimit(120, 60),
    ("GET", "/admin/payments"): RateLimit(120, 60),
    ("GET", "/admin/payments/{payment_id}"): RateLimit(120, 60),
    ("GET", "/admin/users/{user_id}/payments"): RateLimit(120, 60),
    ("GET", "/admin/monitors"): RateLimit(120, 60),
    ("GET", "/admin/incidents"): RateLimit(120, 60),
    ("GET", "/admin/status-pages"): RateLimit(120, 60),
    # --- Admin management ----------------------------------------------------
    ("GET", "/admin/"): RateLimit(60, 60),
    ("POST", "/admin/"): RateLimit(10, 60),
    ("GET", "/admin/me"): RateLimit(120, 60),
    ("DELETE", "/admin/{admin_id}"): RateLimit(10, 60),
    # --- Admin user management ----------------------------------------------
    ("GET", "/admin/users/"): RateLimit(60, 60),
    ("POST", "/admin/users/"): RateLimit(10, 60),
    ("GET", "/admin/users/count"): RateLimit(60, 60),
    ("GET", "/admin/users/{user_id}"): RateLimit(120, 60),
    ("PATCH", "/admin/users/{user_id}"): RateLimit(30, 60),
    ("DELETE", "/admin/users/{user_id}"): RateLimit(10, 60),
    # --- Monitors -------------------------------------------------------------
    ("GET", "/monitors"): RateLimit(120, 60),
    ("POST", "/monitors"): RateLimit(30, 60),
    ("GET", "/monitors/{monitor_id}"): RateLimit(120, 60),
    ("PATCH", "/monitors/{monitor_id}"): RateLimit(60, 60),
    ("DELETE", "/monitors/{monitor_id}"): RateLimit(30, 60),
    ("POST", "/monitors/{monitor_id}/check"): RateLimit(10, 60),
    ("GET", "/monitors/{monitor_id}/checks"): RateLimit(120, 60),
    ("GET", "/monitors/{monitor_id}/stats"): RateLimit(120, 60),
    ("POST", "/monitors/{monitor_id}/incidents"): RateLimit(30, 60),
    # --- Incidents ------------------------------------------------------------
    ("GET", "/incidents"): RateLimit(120, 60),
    ("GET", "/incidents/{incident_id}"): RateLimit(120, 60),
    ("POST", "/incidents/{incident_id}/updates"): RateLimit(60, 60),
    # --- Status pages ---------------------------------------------------------
    ("GET", "/status-pages"): RateLimit(120, 60),
    ("POST", "/status-pages"): RateLimit(10, 60),
    ("GET", "/status-pages/{page_id}"): RateLimit(120, 60),
    ("PATCH", "/status-pages/{page_id}"): RateLimit(60, 60),
    ("DELETE", "/status-pages/{page_id}"): RateLimit(30, 60),
    ("POST", "/status-pages/{page_id}/monitors"): RateLimit(60, 60),
    (
        "DELETE",
        "/status-pages/{page_id}/monitors/{monitor_id}",
    ): RateLimit(60, 60),
    # --- Public status pages --------------------------------------------------
    ("GET", "/public/status/{slug}"): RateLimit(120, 60),
    # --- Telegram bot ---------------------------------------------------------
    ("GET", "/telegram/status"): RateLimit(120, 60),
    ("POST", "/telegram/link-token"): RateLimit(5, 60),
    ("PATCH", "/telegram/notifications"): RateLimit(30, 60),
    ("DELETE", "/telegram/link"): RateLimit(10, 60),
    ("POST", "/telegram/test"): RateLimit(5, 60),
    # --- Billing (Telegram Stars) --------------------------------------------
    ("GET", "/billing/plans"): RateLimit(120, 60),
    ("GET", "/billing/me"): RateLimit(120, 60),
    ("POST", "/billing/checkout"): RateLimit(10, 60),
    # --- Public client configuration -----------------------------------------
    ("GET", "/config"): RateLimit(120, 60),
}


def _iter_routes(routes) -> Iterator:
    """Yield routes from FastAPI's lazy ``_IncludedRouter`` wrappers too."""
    for route in routes:
        candidates = getattr(route, "effective_candidates", None)
        if callable(candidates):
            yield from _iter_routes(candidates())
            continue
        if getattr(route, "endpoint", None) is not None:
            yield route
        elif getattr(route, "routes", None):
            yield from _iter_routes(route.routes)


def apply_rate_limits(app: FastAPI) -> None:
    """Attach the central per-endpoint limits to the app's routes."""
    for route in _iter_routes(app.routes):
        path = str(getattr(route, "path", ""))
        if not path.startswith(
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
            continue

        configured = [
            method
            for method in getattr(route, "methods", None) or ()
            if (method, path) in RATE_LIMITS
        ]
        if not configured:
            continue
        if len(configured) > 1:
            raise RuntimeError(
                f"Route {path} has multiple rate-limit entries; split it by method"
            )

        limit = RATE_LIMITS[(configured[0], path)]
        security_decorator.rate_limit(limit.requests, limit.window)(route.endpoint)
