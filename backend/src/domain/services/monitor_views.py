from datetime import UTC, datetime, timedelta

from domain.entities.monitor import (
    Monitor,
    MonitorStatsSummary,
    MonitorView,
)
from ports.repositories import MonitorStatsRepositoryInterface


async def load_monitor_views(
    monitors: list[Monitor],
    stats_repo: MonitorStatsRepositoryInterface,
) -> list[MonitorView]:
    if not monitors:
        return []

    monitor_ids = {monitor.id for monitor in monitors}
    now = datetime.now(UTC)
    window_end = now + timedelta(hours=1)
    summaries_24h = await stats_repo.summaries_for_monitors(
        monitor_ids,
        start=now - timedelta(hours=24),
        end=window_end,
    )
    summaries_90d = await stats_repo.summaries_for_monitors(
        monitor_ids,
        start=now - timedelta(days=90),
        end=window_end,
    )

    views: list[MonitorView] = []
    for monitor in monitors:
        summary_24h = summaries_24h.get(monitor.id) or MonitorStatsSummary()
        summary_90d = summaries_90d.get(monitor.id) or MonitorStatsSummary()
        avg_latency = (
            summary_24h.avg_latency_ms
            if summary_24h.total_checks > 0
            else monitor.last_latency_ms
        )
        views.append(
            MonitorView(
                monitor=monitor,
                uptime_24h=summary_24h.uptime_percent,
                uptime_90d=summary_90d.uptime_percent,
                avg_latency_ms=avg_latency,
            )
        )
    return views
