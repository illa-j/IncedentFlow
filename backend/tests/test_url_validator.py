from __future__ import annotations

import pytest

from domain.exceptions import ValidationError
from domain.validators import (
    InvalidUrlError,
    UnsafeUrlError,
    UrlValidator,
    is_public_ip,
)


def _resolver(addresses: list[str]):
    async def resolve(host: str, port: int) -> list[str]:
        return addresses

    return resolve


async def test_public_urls_are_accepted():
    validator = UrlValidator(resolver=_resolver(["93.184.216.34"]))

    await validator.validate("https://example.com/health")
    await validator.validate("http://1.1.1.1/status")
    await validator.validate("https://[2606:4700:4700::1111]/")


@pytest.mark.parametrize(
    "url",
    [
        "",
        "ftp://example.com/file",
        "http://user:password@example.com/",
        "https://example.com/path with space",
        "https://",
    ],
)
async def test_invalid_url_formats_are_rejected(url: str):
    validator = UrlValidator(resolver=_resolver(["93.184.216.34"]))

    with pytest.raises(InvalidUrlError):
        await validator.validate(url)


@pytest.mark.parametrize(
    "url",
    [
        "http://localhost/",
        "http://127.0.0.1/",
        "http://10.0.0.1/",
        "http://192.168.1.1/",
        "http://169.254.169.254/latest/meta-data",
        "http://100.64.0.1/",
        "http://[::1]/",
        "http://example.local/",
        "http://metadata.google.internal/",
    ],
)
async def test_non_public_targets_are_blocked(url: str):
    validator = UrlValidator(resolver=_resolver(["93.184.216.34"]))

    with pytest.raises(UnsafeUrlError):
        await validator.validate(url)


async def test_dns_resolution_to_private_address_is_blocked():
    validator = UrlValidator(
        resolver=_resolver(["93.184.216.34", "10.10.0.5"])
    )

    with pytest.raises(UnsafeUrlError):
        await validator.validate("https://mixed.example.com/")


async def test_empty_dns_result_is_rejected():
    validator = UrlValidator(resolver=_resolver([]))

    with pytest.raises(InvalidUrlError):
        await validator.validate("https://missing.example.com/")


async def test_resolver_error_is_rejected():
    async def broken(host: str, port: int) -> list[str]:
        raise OSError("dns failure")

    validator = UrlValidator(resolver=broken)

    with pytest.raises(InvalidUrlError):
        await validator.validate("https://broken.example.com/")


async def test_validation_error_exposes_url_field():
    validator = UrlValidator(resolver=_resolver(["10.0.0.1"]))

    with pytest.raises(ValidationError) as exc_info:
        await validator.validate("https://private.example.com/")

    assert exc_info.value.field == "url"


def test_is_public_ip_handles_mapped_ipv6():
    assert is_public_ip("93.184.216.34") is True
    assert is_public_ip("::ffff:10.0.0.1") is False
    assert is_public_ip("not-an-ip") is False
