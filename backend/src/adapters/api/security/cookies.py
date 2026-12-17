from __future__ import annotations

import ipaddress
from typing import Literal

from fastapi import Request, Response

from adapters.settings import settings

_LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}


def _request_host(request: Request | None) -> str:
    if request is None:
        return ""
    return request.headers.get("host", "").split(",")[0].strip().split(":")[0].lower()


def resolve_cookie_domain(request: Request | None = None) -> str | None:
    host = _request_host(request)
    if not host or host in _LOCAL_HOSTS:
        return None
    try:
        ipaddress.ip_address(host)
        return None
    except ValueError:
        pass
    configured = (
        (settings.WEB_SETTINGS.COOKIE_DOMAIN or "").strip().lstrip(".").lower()
    )
    if not configured:
        return None
    if host == configured or host.endswith("." + configured):
        return settings.WEB_SETTINGS.COOKIE_DOMAIN
    return None


def resolve_cookie_secure(request: Request | None = None) -> bool:
    """Whether the cookie should carry ``Secure``.

    ``COOKIE_SECURE`` describes the environment, not the request. Only loopback
    and private-network HTTP development is special-cased.
    """
    if not settings.WEB_SETTINGS.COOKIE_SECURE:
        return False
    if request is None:
        return True
    host = _request_host(request)
    if host in _LOCAL_HOSTS:
        return request.url.scheme == "https"
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return True
    if address.is_private or address.is_loopback:
        return request.url.scheme == "https"
    return True


def resolve_cookie_samesite(
    samesite: str | None = None,
) -> Literal["lax", "strict", "none"]:
    raw = (
        samesite if samesite is not None else settings.WEB_SETTINGS.COOKIE_SAMESITE
    ).lower()
    if raw in ("lax", "strict", "none"):
        return raw
    return "lax"


def set_cookie(
    response: Response,
    key: str,
    value: str,
    max_age: int | None = None,
    *,
    request: Request | None = None,
    httponly: bool = True,
    secure: bool | None = None,
    samesite: str | None = None,
    domain: str | None = "__auto__",
    path: str = "/",
) -> None:
    if domain == "__auto__":
        domain = resolve_cookie_domain(request)
    if secure is None:
        secure = resolve_cookie_secure(request)
    response.set_cookie(
        key,
        value,
        max_age=max_age,
        httponly=httponly,
        secure=secure,
        samesite=resolve_cookie_samesite(samesite),
        domain=domain,
        path=path,
    )


def delete_cookie(
    response: Response,
    key: str,
    *,
    request: Request | None = None,
    domain: str | None = "__auto__",
    path: str = "/",
) -> None:
    if domain == "__auto__":
        domain = resolve_cookie_domain(request)
    response.delete_cookie(key, domain=domain, path=path)
