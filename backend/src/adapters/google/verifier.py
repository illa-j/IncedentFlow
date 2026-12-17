"""Google Identity Services ID-token verification.

The frontend receives a JWT (``credential``) from GIS and sends it here. The
signature is checked against Google's JWKS, plus ``aud``, ``iss`` and ``exp``.
The key set is cached in memory; the legacy ``tokeninfo`` endpoint is not used
in the hot path.
"""

import asyncio
import time
from typing import Any

import jwt
from jwt import PyJWKClient

from adapters.settings import settings
from domain.entities import GoogleAccountData
from domain.exceptions import GoogleAuthError
from ports.services import GoogleVerifierInterface

GOOGLE_ISSUERS = ("accounts.google.com", "https://accounts.google.com")


class GoogleIdTokenVerifier(GoogleVerifierInterface):
    def __init__(
        self,
        client_id: str | None = None,
        jwks_url: str | None = None,
        ttl_minutes: int | None = None,
        clock_skew_seconds: int | None = None,
    ) -> None:
        google = settings.GOOGLE_SETTINGS
        self._client_id = (
            client_id if client_id is not None else google.GOOGLE_CLIENT_ID
        ).strip()
        self._jwks_url = jwks_url or google.GOOGLE_JWKS_URL
        self._ttl_seconds = (ttl_minutes or google.GOOGLE_JWKS_TTL_MINUTES) * 60
        self._leeway = (
            clock_skew_seconds
            if clock_skew_seconds is not None
            else google.GOOGLE_CLOCK_SKEW_SECONDS
        )
        self._jwks_client: PyJWKClient | None = None
        self._last_unknown_kid_fetch: float = 0.0

    @property
    def configured(self) -> bool:
        return bool(self._client_id)

    def _key_for(self, token: str) -> Any:
        if self._jwks_client is None:
            self._jwks_client = PyJWKClient(
                self._jwks_url,
                cache_keys=True,
                lifespan=self._ttl_seconds,
                timeout=5,
            )
        headers = jwt.get_unverified_header(token)
        kid = headers.get("kid")
        # PyJWKClient re-downloads the set on every unknown kid. A cooldown keeps
        # a stream of random kids from becoming a stream of outbound requests.
        known = {
            key.key_id
            for key in self._jwks_client.get_signing_keys(refresh=False)
        }
        if kid not in known:
            if time.monotonic() - self._last_unknown_kid_fetch < 60:
                raise GoogleAuthError("Unable to resolve Google signing key")
            self._last_unknown_kid_fetch = time.monotonic()
        try:
            signing_key = self._jwks_client.get_signing_key(kid)
        except Exception as e:
            raise GoogleAuthError("Unable to resolve Google signing key") from e
        return signing_key.key

    async def verify(self, credential: str) -> GoogleAccountData:
        if not self.configured:
            raise GoogleAuthError("Google login is not configured")
        if not credential or not credential.strip():
            raise GoogleAuthError("Missing Google credential")

        token = credential.strip()
        try:
            key = await asyncio.to_thread(self._key_for, token)
            payload: dict[str, Any] = jwt.decode(
                token,
                key,
                algorithms=["RS256"],
                audience=self._client_id,
                issuer=list(GOOGLE_ISSUERS),
                leeway=self._leeway,
                options={"require": ["exp", "iat", "sub", "aud", "iss"]},
            )
        except jwt.ExpiredSignatureError as e:
            raise GoogleAuthError("Google credential has expired") from e
        except jwt.InvalidTokenError as e:
            raise GoogleAuthError("Invalid Google credential") from e

        sub = payload.get("sub")
        if not sub:
            raise GoogleAuthError("Google credential has no subject")

        email = payload.get("email")
        email_verified = bool(payload.get("email_verified", False))
        if email and not email_verified:
            raise GoogleAuthError("Google email is not verified")

        return GoogleAccountData(
            sub=str(sub),
            email=email,
            email_verified=email_verified,
            name=payload.get("name"),
            given_name=payload.get("given_name"),
            family_name=payload.get("family_name"),
            picture=payload.get("picture"),
        )
