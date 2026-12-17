from pydantic import Field

from adapters.settings.base import BaseAppSettings


class WorkerJobSettings(BaseAppSettings):
    """ARQ worker and background probing configuration."""

    ARQ_REDIS_URL: str = "redis://localhost:6379/0"
    WORKER_REGION: str = "default"
    WORKER_MAX_JOBS: int = Field(default=20, ge=1, le=1000)
    WORKER_JOB_TIMEOUT_SECONDS: int = Field(default=30, ge=5, le=300)
    MONITOR_DISPATCH_BATCH_SIZE: int = Field(default=100, ge=1, le=1000)
    MONITOR_RAW_RETENTION_DAYS: int = Field(default=30, ge=1, le=3650)
    MONITOR_HOURLY_RETENTION_DAYS: int = Field(default=400, ge=7, le=3650)
