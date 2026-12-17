from pydantic import model_validator

from adapters.settings.base import BaseAppSettings

MIN_SECRET_LENGTH = 32
# Refresh sessions shorter than a day log everybody out too often. The value is
# in minutes, not days: 10080 is a week.
MIN_REFRESH_MINUTES = 24 * 60


class JwtTokenSettings(BaseAppSettings):
    JWT_ALGORITHM: str = "HS256"
    ACCESS_KEY_TIMEDELTA_MINUTES: int = 60
    REFRESH_KEY_TIMEDELTA_MINUTES: int = 10080
    SECRET_KEY_ACCESS: str
    SECRET_KEY_REFRESH: str

    @model_validator(mode="after")
    def _check_fail_fast(self) -> JwtTokenSettings:
        if (
            len(self.SECRET_KEY_ACCESS) < MIN_SECRET_LENGTH
            or len(self.SECRET_KEY_REFRESH) < MIN_SECRET_LENGTH
        ):
            raise ValueError(
                f"JWT secrets must be at least {MIN_SECRET_LENGTH} characters"
            )
        if self.SECRET_KEY_ACCESS == self.SECRET_KEY_REFRESH:
            raise ValueError("SECRET_KEY_ACCESS and SECRET_KEY_REFRESH must differ")
        if self.REFRESH_KEY_TIMEDELTA_MINUTES < MIN_REFRESH_MINUTES:
            raise ValueError(
                "REFRESH_KEY_TIMEDELTA_MINUTES is in MINUTES and must be at least "
                f"{MIN_REFRESH_MINUTES} (one day); 10080 is a week"
            )
        if (
            self.REFRESH_KEY_TIMEDELTA_MINUTES
            < self.ACCESS_KEY_TIMEDELTA_MINUTES
        ):
            raise ValueError(
                "REFRESH_KEY_TIMEDELTA_MINUTES must not be shorter than the "
                "access token lifetime"
            )
        return self
