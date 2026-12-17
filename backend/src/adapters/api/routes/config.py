from fastapi import APIRouter, status

from adapters.api.schemas import PublicConfigSchema
from adapters.api.security.guard import security_decorator
from adapters.settings import settings

router = APIRouter(prefix="/config", tags=["config"])


@router.get(
    "",
    response_model=PublicConfigSchema,
    status_code=status.HTTP_200_OK,
)
# The browser sends a Referer that guard's SSRF heuristics flag in local
# development. This endpoint exposes only public client configuration.
@security_decorator.suspicious_detection(False)
async def public_config() -> PublicConfigSchema:
    google = settings.GOOGLE_SETTINGS
    telegram = settings.TELEGRAM_SETTINGS
    bot_username = telegram.BOT_USERNAME.strip().lstrip("@") or None

    return PublicConfigSchema(
        google_enabled=google.configured,
        google_client_id=google.GOOGLE_CLIENT_ID.strip() or None,
        telegram_enabled=bool(bot_username),
        telegram_bot_username=bot_username,
    )
