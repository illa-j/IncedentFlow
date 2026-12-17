"""Per-endpoint HTTP cache policy in one place.

The table is keyed by ``(METHOD, route path)``. Authenticated API routes are
``no-store``; public documentation gets a short shared-cache lifetime.

A future public GET endpoint can opt in with, for example:

    ("GET", "/public/status"): CachePolicy.public(max_age=60),
"""

from dataclasses import dataclass
from typing import Literal

from adapters.api.security.rate_limits import RATE_LIMITS


@dataclass(frozen=True, slots=True)
class CachePolicy:
    """A ``Cache-Control`` policy and optional ``Vary`` headers."""

    visibility: Literal["no-store", "public", "private"]
    max_age: int | None = None
    stale_while_revalidate: int | None = None
    immutable: bool = False
    vary: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        if self.visibility == "no-store":
            return
        if self.max_age is None or self.max_age < 0:
            raise ValueError("cacheable policies require max_age >= 0")
        if (
            self.stale_while_revalidate is not None
            and self.stale_while_revalidate < 0
        ):
            raise ValueError("stale_while_revalidate must be >= 0")

    def header(self) -> str:
        if self.visibility == "no-store":
            return "no-store"
        parts = [self.visibility, f"max-age={self.max_age}"]
        if self.visibility == "private":
            parts.append("must-revalidate")
        if self.stale_while_revalidate is not None:
            parts.append(
                f"stale-while-revalidate={self.stale_while_revalidate}"
            )
        if self.immutable:
            parts.append("immutable")
        return ", ".join(parts)

    @classmethod
    def no_store(cls) -> CachePolicy:
        return cls("no-store")

    @classmethod
    def public(
        cls,
        max_age: int,
        stale_while_revalidate: int | None = None,
        *,
        immutable: bool = False,
    ) -> CachePolicy:
        return cls(
            "public",
            max_age=max_age,
            stale_while_revalidate=stale_while_revalidate,
            immutable=immutable,
        )

    @classmethod
    def private(cls, max_age: int) -> CachePolicy:
        return cls(
            "private",
            max_age=max_age,
            vary=("Authorization", "Cookie"),
        )


NO_STORE = CachePolicy.no_store()
PUBLIC_DOCS = CachePolicy.public(300, stale_while_revalidate=60)
DEFAULT_POLICY = NO_STORE

CACHE_POLICIES: dict[tuple[str, str], CachePolicy] = {
    # Every authenticated API route already has a central rate-limit entry.
    **{key: NO_STORE for key in RATE_LIMITS},
    # Billing plan catalog is public and changes rarely.
    ("GET", "/billing/plans"): CachePolicy.public(
        300, stale_while_revalidate=60
    ),
    # Public client configuration is safe to cache briefly.
    ("GET", "/config"): CachePolicy.public(300, stale_while_revalidate=60),
    # Public status pages can be cached briefly at the edge and in the browser.
    ("GET", "/public/status/{slug}"): CachePolicy.public(
        30, stale_while_revalidate=30
    ),
    # Public, static-ish surfaces.
    ("GET", "/openapi.json"): PUBLIC_DOCS,
    ("GET", "/docs"): PUBLIC_DOCS,
    ("GET", "/docs/oauth2-redirect"): PUBLIC_DOCS,
    ("GET", "/redoc"): PUBLIC_DOCS,
    # Health is cheap but must never be cached.
    ("GET", "/health"): NO_STORE,
    ("GET", "/health/ready"): NO_STORE,
}
