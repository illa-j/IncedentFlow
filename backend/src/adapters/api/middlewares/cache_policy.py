from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from adapters.api.cache_policy import CACHE_POLICIES, DEFAULT_POLICY


def _merge_vary(response: Response, values: tuple[str, ...]) -> None:
    if not values:
        return
    existing = [
        item.strip()
        for item in response.headers.get("Vary", "").split(",")
        if item.strip()
    ]
    lowered = {item.lower() for item in existing}
    for value in values:
        if value.lower() not in lowered:
            existing.append(value)
            lowered.add(value.lower())
    response.headers["Vary"] = ", ".join(existing)


class CachePolicyMiddleware(BaseHTTPMiddleware):
    """Apply the central ``Cache-Control`` policy to every response."""

    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        response = await call_next(request)

        method = "GET" if request.method == "HEAD" else request.method
        route = request.scope.get("route")
        route_path = getattr(route, "path", None)
        policy = (
            CACHE_POLICIES.get((method, route_path)) if route_path else None
        )
        if policy is None:
            policy = CACHE_POLICIES.get(
                (method, request.url.path), DEFAULT_POLICY
            )

        response.headers["Cache-Control"] = policy.header()
        _merge_vary(response, policy.vary)
        return response
