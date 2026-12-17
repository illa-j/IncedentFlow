from __future__ import annotations

import asyncio
import ipaddress
import socket
from collections.abc import Awaitable, Callable
from urllib.parse import urlparse

from domain.exceptions import ValidationError

MAX_URL_LENGTH = 2048
_BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
}
_BLOCKED_SUFFIXES = (".localhost", ".local", ".internal")
_SHARED_ADDRESS_SPACE = ipaddress.ip_network("100.64.0.0/10")

DnsResolver = Callable[[str, int], Awaitable[list[str]]]


class InvalidUrlError(ValidationError):
    def __init__(self, message: str):
        super().__init__(field="url", message=message)


class UnsafeUrlError(ValidationError):
    def __init__(self, message: str):
        super().__init__(field="url", message=message)


async def _default_resolver(host: str, port: int) -> list[str]:
    loop = asyncio.get_running_loop()
    infos = await loop.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    return sorted({str(info[4][0]) for info in infos})


def is_public_ip(value: str | ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    try:
        address = ipaddress.ip_address(value)
    except ValueError:
        return False
    if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped:
        address = address.ipv4_mapped
    if not address.is_global:
        return False
    if isinstance(address, ipaddress.IPv4Address) and address in _SHARED_ADDRESS_SPACE:
        return False
    return True


class UrlValidator:
    """Validates monitor URLs and blocks private/non-public targets (SSRF)."""

    def __init__(self, resolver: DnsResolver | None = None) -> None:
        self._resolver = resolver or _default_resolver

    async def validate(self, raw_url: str) -> None:
        url = raw_url.strip()
        if not url:
            raise InvalidUrlError("URL cannot be empty.")
        if len(url) > MAX_URL_LENGTH:
            raise InvalidUrlError(
                f"URL must not exceed {MAX_URL_LENGTH} characters."
            )
        if any(character.isspace() for character in url):
            raise InvalidUrlError("URL must not contain whitespace.")

        try:
            parsed = urlparse(url)
        except ValueError as exc:
            raise InvalidUrlError("URL is not valid.") from exc

        if parsed.scheme not in {"http", "https"}:
            raise InvalidUrlError("URL must start with http:// or https://.")
        if parsed.username is not None or parsed.password is not None:
            raise InvalidUrlError("URL must not contain credentials.")
        if not parsed.hostname:
            raise InvalidUrlError("URL must contain a valid hostname.")

        try:
            port = parsed.port or (443 if parsed.scheme == "https" else 80)
        except ValueError as exc:
            raise InvalidUrlError("URL contains an invalid port.") from exc

        try:
            host = parsed.hostname.encode("idna").decode("ascii").lower().rstrip(".")
        except UnicodeError as exc:
            raise InvalidUrlError("URL contains an invalid hostname.") from exc

        if not host:
            raise InvalidUrlError("URL must contain a valid hostname.")
        if host in _BLOCKED_HOSTNAMES or host.endswith(_BLOCKED_SUFFIXES):
            raise UnsafeUrlError("URL target must be a public internet host.")

        try:
            literal_ip = ipaddress.ip_address(host)
        except ValueError:
            literal_ip = None

        if literal_ip is not None:
            if not is_public_ip(literal_ip):
                raise UnsafeUrlError("URL target must be a public internet host.")
            return

        try:
            addresses = await self._resolver(host, port)
        except OSError as exc:
            raise InvalidUrlError("Could not resolve the URL hostname.") from exc

        if not addresses:
            raise InvalidUrlError("Could not resolve the URL hostname.")
        for raw_address in addresses:
            try:
                address = ipaddress.ip_address(raw_address)
            except ValueError as exc:
                raise InvalidUrlError(
                    "URL hostname resolved to an invalid address."
                ) from exc
            if not is_public_ip(address):
                raise UnsafeUrlError("URL target must be a public internet host.")
