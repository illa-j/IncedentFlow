from __future__ import annotations

from starlette.types import ASGIApp, Receive, Scope, Send


class TrailingSlashMiddleware:
    """Accept slashless URLs for endpoints declared with a trailing slash.

    Next.js rewrites can normalize ``/api/users/login/`` to
    ``/api/users/login`` before proxying, while several legacy auth/admin
    endpoints are registered under ``.../``. Rewriting the path before routing
    keeps those integrations working without redirects or 405 responses.
    """

    def __init__(self, app: ASGIApp, *, paths: frozenset[str]) -> None:
        self.app = app
        self.paths = paths

    async def __call__(
        self, scope: Scope, receive: Receive, send: Send
    ) -> None:
        if scope["type"] == "http":
            path = scope.get("path", "")
            if path and not path.endswith("/") and f"{path}/" in self.paths:
                scope = dict(scope)
                scope["path"] = f"{path}/"
                raw_path = scope.get("raw_path")
                if raw_path is not None:
                    scope["raw_path"] = raw_path + b"/"
        await self.app(scope, receive, send)
