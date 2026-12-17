from adapters.settings.base import BaseAppSettings


class GoogleSettings(BaseAppSettings):
    """Google Identity Services ID-token flow.

    An empty ``GOOGLE_CLIENT_ID`` disables Google login; the endpoint answers
    501 instead of pretending to authenticate anybody.
    """

    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_JWKS_URL: str = "https://www.googleapis.com/oauth2/v3/certs"
    GOOGLE_JWKS_TTL_MINUTES: int = 60
    GOOGLE_CLOCK_SKEW_SECONDS: int = 60

    @property
    def configured(self) -> bool:
        return bool(self.GOOGLE_CLIENT_ID.strip())
