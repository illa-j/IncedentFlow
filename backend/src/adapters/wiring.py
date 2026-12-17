from adapters.database.database_manager import DatabaseManager
from adapters.database.repositories import (
    BillingPaymentRepository,
    IncidentRepository,
    MonitorCheckRepository,
    MonitorRepository,
    MonitorStatsRepository,
    NotificationDeliveryRepository,
    StatusPageRepository,
    TelegramChatRepository,
    TelegramLinkTokenRepository,
    UserRepository,
    UserSubscriptionRepository,
)
from adapters.probing import HttpxProbeClient
from adapters.settings import settings
from adapters.telegram import TelegramClient
from domain.services import (
    BillingService,
    IncidentService,
    MonitorScheduler,
    MonitorService,
    NotificationService,
    ProbeService,
    StatusPageService,
    TelegramBotService,
    TelegramLinkService,
)
from domain.validators import UrlValidator
from ports.services import (
    HttpProbeClientInterface,
    TelegramBotApiInterface,
    TelegramNotifierInterface,
)


def build_billing_service(
    manager: DatabaseManager,
    *,
    telegram_api: TelegramBotApiInterface | None = None,
) -> BillingService:
    return BillingService(
        BillingPaymentRepository(manager),
        UserSubscriptionRepository(manager),
        UserRepository(manager),
        TelegramChatRepository(manager),
        MonitorRepository(manager),
        StatusPageRepository(manager),
        telegram_api or TelegramClient(),
    )


def build_monitor_service(
    manager: DatabaseManager,
    *,
    url_validator: UrlValidator | None = None,
    billing_service: BillingService | None = None,
) -> MonitorService:
    return MonitorService(
        MonitorRepository(manager),
        MonitorCheckRepository(manager),
        MonitorStatsRepository(manager),
        url_validator or UrlValidator(),
        billing_service=billing_service or build_billing_service(manager),
    )


def build_incident_service(manager: DatabaseManager) -> IncidentService:
    return IncidentService(
        IncidentRepository(manager),
        MonitorRepository(manager),
    )


def build_status_page_service(
    manager: DatabaseManager,
    *,
    billing_service: BillingService | None = None,
) -> StatusPageService:
    return StatusPageService(
        StatusPageRepository(manager),
        MonitorRepository(manager),
        MonitorStatsRepository(manager),
        IncidentRepository(manager),
        billing_service=billing_service or build_billing_service(manager),
    )


def build_monitor_scheduler(manager: DatabaseManager) -> MonitorScheduler:
    return MonitorScheduler(MonitorRepository(manager))


def build_probe_service(
    manager: DatabaseManager,
    *,
    region: str,
    probe_client: HttpProbeClientInterface | None = None,
) -> ProbeService:
    return ProbeService(
        MonitorRepository(manager),
        MonitorCheckRepository(manager),
        MonitorStatsRepository(manager),
        IncidentRepository(manager),
        probe_client or HttpxProbeClient(),
        region=region,
    )


def build_notification_service(
    manager: DatabaseManager,
    *,
    notifier: TelegramNotifierInterface | None = None,
    public_app_url: str | None = None,
) -> NotificationService:
    telegram_settings = settings.TELEGRAM_SETTINGS
    return NotificationService(
        IncidentRepository(manager),
        MonitorRepository(manager),
        UserRepository(manager),
        NotificationDeliveryRepository(manager),
        notifier or TelegramClient(),
        chat_repo=TelegramChatRepository(manager),
        public_app_url=public_app_url or telegram_settings.public_app_url,
    )


def build_telegram_link_service(
    manager: DatabaseManager,
    *,
    notifier: TelegramNotifierInterface | None = None,
) -> TelegramLinkService:
    telegram_settings = settings.TELEGRAM_SETTINGS
    return TelegramLinkService(
        TelegramChatRepository(manager),
        TelegramLinkTokenRepository(manager),
        UserRepository(manager),
        notifier or TelegramClient(),
        token_ttl_minutes=telegram_settings.TELEGRAM_LINK_TOKEN_TTL_MINUTES,
    )


def build_telegram_bot_service(
    manager: DatabaseManager,
    *,
    telegram_api: TelegramBotApiInterface | None = None,
    public_app_url: str | None = None,
    billing_service: BillingService | None = None,
) -> TelegramBotService:
    telegram_settings = settings.TELEGRAM_SETTINGS
    api = telegram_api or TelegramClient()
    return TelegramBotService(
        TelegramChatRepository(manager),
        TelegramLinkTokenRepository(manager),
        UserRepository(manager),
        MonitorRepository(manager),
        MonitorStatsRepository(manager),
        IncidentRepository(manager),
        api,
        public_app_url=public_app_url or telegram_settings.public_app_url,
        billing_service=billing_service
        or build_billing_service(manager, telegram_api=api),
    )
