from __future__ import annotations

import socket
import ssl
import time
from urllib.parse import urljoin

import httpx

from domain.entities.monitor import Monitor, ProbeResult
from domain.enums import ProbeErrorCode
from domain.exceptions import ValidationError
from domain.validators import UnsafeUrlError, UrlValidator
from ports.services import HttpProbeClientInterface

MAX_REDIRECTS = 5
MAX_BODY_BYTES = 65_536
REDIRECT_STATUSES = frozenset({301, 302, 303, 307, 308})


def _elapsed_ms(started: float) -> int:
    return max(0, int((time.monotonic() - started) * 1000))


def _classify_http_error(exc: httpx.HTTPError) -> tuple[str, str]:
    if isinstance(exc, httpx.TimeoutException):
        return ProbeErrorCode.timeout.value, "Request timed out."
    if isinstance(exc, httpx.ConnectError):
        cause = exc.__cause__
        for _ in range(5):
            if cause is None:
                break
            if isinstance(cause, ssl.SSLError):
                return ProbeErrorCode.tls.value, "TLS handshake failed."
            if isinstance(cause, socket.gaierror):
                return ProbeErrorCode.dns.value, "Could not resolve hostname."
            cause = cause.__cause__
        return ProbeErrorCode.connection.value, "Could not connect to target."
    return ProbeErrorCode.connection.value, "Request failed."


class HttpxProbeClient(HttpProbeClientInterface):
    def __init__(
        self,
        *,
        validator: UrlValidator | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
        user_agent: str = "IncidentFlowBot/1.0",
    ) -> None:
        self._validator = validator or UrlValidator()
        self._transport = transport
        self._user_agent = user_agent

    async def probe(self, monitor: Monitor) -> ProbeResult:
        started = time.monotonic()
        current_url = monitor.url

        async with httpx.AsyncClient(
            transport=self._transport,
            follow_redirects=False,
            headers={
                "User-Agent": self._user_agent,
                "Accept": "*/*",
            },
        ) as client:
            for hop in range(MAX_REDIRECTS + 1):
                try:
                    await self._validator.validate(current_url)
                except ValidationError as exc:
                    error_code = (
                        ProbeErrorCode.blocked_target.value
                        if isinstance(exc, UnsafeUrlError)
                        else ProbeErrorCode.invalid_url.value
                    )
                    return ProbeResult(
                        ok=False,
                        status_code=None,
                        latency_ms=_elapsed_ms(started),
                        error_code=error_code,
                        error_message=exc.message[:255],
                    )

                try:
                    async with client.stream(
                        "GET",
                        current_url,
                        timeout=monitor.timeout_seconds,
                    ) as response:
                        latency_ms = _elapsed_ms(started)
                        if (
                            response.status_code in REDIRECT_STATUSES
                            and response.headers.get("location")
                        ):
                            if hop == MAX_REDIRECTS:
                                return ProbeResult(
                                    ok=False,
                                    status_code=response.status_code,
                                    latency_ms=latency_ms,
                                    error_code=ProbeErrorCode.redirects.value,
                                    error_message="Too many redirects.",
                                )
                            current_url = urljoin(
                                current_url,
                                response.headers["location"],
                            )
                            continue

                        received = 0
                        async for chunk in response.aiter_bytes(
                            chunk_size=8192
                        ):
                            received += len(chunk)
                            if received >= MAX_BODY_BYTES:
                                break

                        ok = response.status_code == monitor.expected_status
                        return ProbeResult(
                            ok=ok,
                            status_code=response.status_code,
                            latency_ms=latency_ms,
                            error_code=None,
                            error_message=(
                                None
                                if ok
                                else (
                                    f"Expected {monitor.expected_status}, "
                                    f"got {response.status_code}"
                                )
                            ),
                        )
                except httpx.HTTPError as exc:
                    error_code, message = _classify_http_error(exc)
                    return ProbeResult(
                        ok=False,
                        status_code=None,
                        latency_ms=_elapsed_ms(started),
                        error_code=error_code,
                        error_message=message,
                    )

        return ProbeResult(
            ok=False,
            status_code=None,
            latency_ms=_elapsed_ms(started),
            error_code=ProbeErrorCode.redirects.value,
            error_message="Too many redirects.",
        )
