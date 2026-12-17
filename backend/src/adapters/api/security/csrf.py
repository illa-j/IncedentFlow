import hashlib
import hmac
import ipaddress
import secrets
from urllib.parse import urlsplit

from fastapi import Request, Response

from adapters.api.security.cookies import (
    resolve_cookie_domain,
    resolve_cookie_samesite,
    resolve_cookie_secure,
)
from adapters.settings import settings


def _signature(nonce: str) -> str:
    """HMAC of the nonce under the server-only access secret."""
    key = settings.JWT_TOKEN_SETTINGS.SECRET_KEY_ACCESS.encode()
    return hmac.new(key, nonce.encode(), hashlib.sha256).hexdigest()


def new_csrf_token() -> str:
    nonce = secrets.token_urlsafe(32)
    return f"{nonce}.{_signature(nonce)}"


def token_is_valid(token: str | None) -> bool:
    """Whether the token is the server's own signed token, not arbitrary bytes."""
    if not token or "." not in token:
        return False
    nonce, _, signature = token.rpartition(".")
    if not nonce or not signature:
        return False
    try:
        return hmac.compare_digest(_signature(nonce), signature)
    except TypeError:
        return False


def set_csrf_cookie(response: Response, request: Request | None = None) -> str:
    web = settings.WEB_SETTINGS
    token = new_csrf_token()
    response.set_cookie(
        web.CSRF_COOKIE_NAME,
        token,
        httponly=False,
        secure=resolve_cookie_secure(request),
        samesite=resolve_cookie_samesite(web.COOKIE_SAMESITE),
        domain=resolve_cookie_domain(request),
        path="/",
    )
    return token


def delete_csrf_cookie(response: Response, request: Request | None = None) -> None:
    web = settings.WEB_SETTINGS
    response.delete_cookie(
        web.CSRF_COOKIE_NAME, domain=resolve_cookie_domain(request), path="/"
    )


def clear_csrf_cookie_variants(
    response: Response, request: Request | None = None
) -> None:
    """Expire host-only and Domain variants of the CSRF cookie."""
    web = settings.WEB_SETTINGS
    response.delete_cookie(web.CSRF_COOKIE_NAME, path="/")
    domain = resolve_cookie_domain(request)
    if domain:
        response.delete_cookie(web.CSRF_COOKIE_NAME, domain=domain, path="/")


def renew_csrf_cookie(response: Response, request: Request | None = None) -> str:
    clear_csrf_cookie_variants(response, request)
    return set_csrf_cookie(response, request)


def auth_cookie_names() -> tuple[str, ...]:
    web = settings.WEB_SETTINGS
    return (
        web.ADMIN_ACCESS_TOKEN_COOKIE,
        web.ADMIN_REFRESH_TOKEN_COOKIE,
        web.CLIENT_ACCESS_TOKEN_COOKIE,
        web.CLIENT_REFRESH_TOKEN_COOKIE,
    )


def is_exempt(path: str) -> bool:
    raw = settings.WEB_SETTINGS.CSRF_EXEMPT_PATHS
    return path in {item.strip() for item in raw.split(",") if item.strip()}


def origin_allowed(request: Request) -> bool:
    """Reject a foreign Origin on state-changing requests.

    A request with no Origin header is not browser CSRF and is allowed through;
    cookie-less login/link endpoints still need the origin check.
    """
    origin = request.headers.get("origin")
    if origin is None:
        return True
    try:
        parsed = urlsplit(origin)
        if (
            parsed.scheme not in {"http", "https"}
            or not parsed.netloc
            or parsed.username is not None
            or parsed.path not in {"", "/"}
            or parsed.query
            or parsed.fragment
        ):
            return False
    except ValueError:
        return False

    scheme = request.url.scheme
    if request.client:
        try:
            peer = ipaddress.ip_address(request.client.host)
            trusted = any(
                peer in ipaddress.ip_network(network.strip())
                for network in settings.SECURITY_SETTINGS.SECURITY_TRUSTED_PROXIES.split(
                    ","
                )
                if network.strip()
            )
        except ValueError:
            trusted = False
        forwarded = request.headers.get("x-forwarded-proto")
        if trusted and forwarded in {"http", "https"}:
            scheme = forwarded

    if parsed.scheme == scheme and parsed.netloc == request.headers.get("host", ""):
        return True
    return origin in set(settings.WEB_SETTINGS.cors_allowed_origins)


