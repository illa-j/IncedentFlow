import hmac
from logging import getLogger

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.responses import Response as StarletteResponse

from adapters.api.security.csrf import (
    auth_cookie_names,
    is_exempt,
    origin_allowed,
    renew_csrf_cookie,
    token_is_valid,
)
from adapters.settings import settings

logger = getLogger(__name__)

SAFE_METHODS = {"GET", "HEAD", "OPTIONS", "TRACE"}
# Public cacheable responses must not carry Set-Cookie: shared caches and
# CDNs would refuse to store them. The frontend obtains its CSRF cookie from
# an authenticated/uncached route such as /users/me/.
_CSRF_COOKIE_EXEMPT_PREFIXES = ("/config",)



class CSRFMiddleware(BaseHTTPMiddleware):
    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> StarletteResponse:
        web = settings.WEB_SETTINGS
        path = request.url.path

        if request.method not in SAFE_METHODS and not origin_allowed(request):
            logger.warning("Cross-origin %s %s rejected", request.method, path)
            return JSONResponse(
                status_code=403, content={"detail": "Cross-origin request rejected"}
            )

        if is_exempt(path):
            return await call_next(request)

        if request.method in SAFE_METHODS:
            response = await call_next(request)
            if path.startswith(_CSRF_COOKIE_EXEMPT_PREFIXES):
                return response
            if not token_is_valid(request.cookies.get(web.CSRF_COOKIE_NAME)):
                renew_csrf_cookie(response, request)
            return response

        if not any(name in request.cookies for name in auth_cookie_names()):
            # No session is attached by the browser; login endpoints must be
            # safe on their own merits.
            return await call_next(request)

        expected = request.cookies.get(web.CSRF_COOKIE_NAME)
        actual = request.headers.get(web.CSRF_HEADER_NAME)
        if (
            not token_is_valid(expected)
            or not actual
            or not hmac.compare_digest((expected or "").encode(), actual.encode())
        ):
            logger.warning("CSRF check failed for %s %s", request.method, path)
            return JSONResponse(
                status_code=403, content={"detail": "CSRF token missing or invalid"}
            )

        return await call_next(request)


