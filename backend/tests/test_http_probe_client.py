from __future__ import annotations

import socket
import uuid
from datetime import UTC, datetime

import httpx

from adapters.probing import HttpxProbeClient
from domain.entities.monitor import Monitor
from domain.enums import MonitorStatus, ProbeErrorCode


def _monitor(
    url: str = "https://1.1.1.1/health", expected_status: int = 200
) -> Monitor:
    return Monitor(
        id=uuid.uuid7(),
        user_id=uuid.uuid7(),
        name="Probe",
        url=url,
        method="GET",
        expected_status=expected_status,
        interval_seconds=60,
        timeout_seconds=5,
        is_active=True,
        status=MonitorStatus.pending,
        consecutive_failures=0,
        failure_threshold=2,
        last_status_code=None,
        last_latency_ms=None,
        last_error=None,
        last_checked_at=None,
        next_check_at=datetime.now(UTC),
    )


async def test_probe_success_and_unexpected_status():
    client = HttpxProbeClient(
        transport=httpx.MockTransport(
            lambda request: httpx.Response(200, text="ok")
        )
    )
    result = await client.probe(_monitor())
    assert result.ok is True
    assert result.status_code == 200
    assert result.latency_ms >= 0
    assert result.error_code is None

    client = HttpxProbeClient(
        transport=httpx.MockTransport(
            lambda request: httpx.Response(503, text="down")
        )
    )
    result = await client.probe(_monitor())
    assert result.ok is False
    assert result.status_code == 503
    assert result.error_code is None
    assert result.error_message == "Expected 200, got 503"


async def test_probe_blocks_redirect_to_private_target():
    calls: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(str(request.url))
        if len(calls) == 1:
            return httpx.Response(
                302, headers={"location": "http://10.0.0.5/secret"}
            )
        return httpx.Response(200)

    client = HttpxProbeClient(transport=httpx.MockTransport(handler))
    result = await client.probe(_monitor())
    assert result.ok is False
    assert result.status_code is None
    assert result.error_code == ProbeErrorCode.blocked_target.value
    assert calls == ["https://1.1.1.1/health"]


async def test_probe_classifies_timeout_and_dns_errors():
    def timeout_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timed out", request=request)

    client = HttpxProbeClient(
        transport=httpx.MockTransport(timeout_handler)
    )
    result = await client.probe(_monitor())
    assert result.ok is False
    assert result.error_code == ProbeErrorCode.timeout.value
    assert result.status_code is None

    def dns_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("dns", request=request) from socket.gaierror(
            8, "nodename nor servname provided"
        )

    client = HttpxProbeClient(transport=httpx.MockTransport(dns_handler))
    result = await client.probe(_monitor())
    assert result.ok is False
    assert result.error_code == ProbeErrorCode.dns.value


async def test_probe_reports_too_many_redirects():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            302, headers={"location": "https://1.1.1.1/again"}
        )

    client = HttpxProbeClient(transport=httpx.MockTransport(handler))
    result = await client.probe(_monitor())
    assert result.ok is False
    assert result.error_code == ProbeErrorCode.redirects.value
    assert result.status_code == 302
