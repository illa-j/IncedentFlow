from arq import cron
from arq.connections import RedisSettings

from adapters.settings import settings
from adapters.worker.tasks import (
    cleanup_expired_refresh_tokens,
    cleanup_expired_telegram_link_tokens,
    dispatch_due_checks,
    probe_monitor,
    rollup_and_cleanup_checks,
    send_incident_alert,
)


class WorkerSettings:
    redis_settings = RedisSettings.from_dsn(
        settings.WORKER_SETTINGS.ARQ_REDIS_URL
    )
    functions = [probe_monitor, send_incident_alert]
    cron_jobs = [
        cron(
            dispatch_due_checks,
            name="dispatch_due_checks",
            second={0, 10, 20, 30, 40, 50},
            unique=True,
            timeout=20,
        ),
        cron(
            cleanup_expired_refresh_tokens,
            name="cleanup_expired_refresh_tokens",
            minute={0},
            second={0},
            unique=True,
            timeout=60,
        ),
        cron(
            cleanup_expired_telegram_link_tokens,
            name="cleanup_expired_telegram_link_tokens",
            minute={10},
            second={0},
            unique=True,
            timeout=60,
        ),
        cron(
            rollup_and_cleanup_checks,
            name="rollup_and_cleanup_checks",
            minute={5},
            second={0},
            unique=True,
            timeout=120,
        ),
    ]
    max_jobs = settings.WORKER_SETTINGS.WORKER_MAX_JOBS
    job_timeout = settings.WORKER_SETTINGS.WORKER_JOB_TIMEOUT_SECONDS
    keep_result = 3600
    health_check_interval = 60
