from fastapi import APIRouter, HTTPException, status

from adapters.api.dependencies import (
    TelegramLinkServiceDep,
    VerifiedUser,
)
from adapters.api.schemas import (
    TelegramLinkTokenSchema,
    TelegramNotificationsUpdateSchema,
    TelegramStatusSchema,
)
from adapters.settings import settings
from adapters.telegram import TelegramNotifyError
from domain.entities.telegram import TelegramChat

router = APIRouter(prefix="/telegram", tags=["telegram"])


def _status_schema(chat: TelegramChat | None) -> TelegramStatusSchema:
    return TelegramStatusSchema(
        linked=chat is not None,
        notifications_enabled=chat.notifications_enabled if chat else False,
        telegram_username=chat.username if chat else None,
        linked_at=chat.linked_at if chat else None,
        bot_username=settings.TELEGRAM_SETTINGS.bot_username or None,
    )


@router.get(
    "/status",
    response_model=TelegramStatusSchema,
    status_code=status.HTTP_200_OK,
)
async def get_telegram_status(
    user: VerifiedUser,
    service: TelegramLinkServiceDep,
) -> TelegramStatusSchema:
    chat = await service.get_chat(user.id)
    return _status_schema(chat)


@router.post(
    "/link-token",
    response_model=TelegramLinkTokenSchema,
    status_code=status.HTTP_201_CREATED,
)
async def create_telegram_link_token(
    user: VerifiedUser,
    service: TelegramLinkServiceDep,
) -> TelegramLinkTokenSchema:
    telegram = settings.TELEGRAM_SETTINGS
    bot_username = telegram.bot_username
    if not bot_username or not telegram.bot_tokens:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Telegram bot is not configured",
        )
    raw_token, token = await service.create_link_token(user.id)
    return TelegramLinkTokenSchema(
        deep_link=f"https://t.me/{bot_username}?start={raw_token}",
        expires_at=token.expires_at,
    )


@router.patch(
    "/notifications",
    response_model=TelegramStatusSchema,
    status_code=status.HTTP_200_OK,
)
async def update_telegram_notifications(
    data: TelegramNotificationsUpdateSchema,
    user: VerifiedUser,
    service: TelegramLinkServiceDep,
) -> TelegramStatusSchema:
    chat = await service.set_notifications(user.id, data.enabled)
    return _status_schema(chat)


@router.delete(
    "/link",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def unlink_telegram(
    user: VerifiedUser,
    service: TelegramLinkServiceDep,
) -> None:
    await service.unlink(user.id)


@router.post(
    "/test",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def send_telegram_test_message(
    user: VerifiedUser,
    service: TelegramLinkServiceDep,
) -> None:
    try:
        await service.send_test_message(user.id)
    except TelegramNotifyError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "Telegram rejected the test message. The bot may have been "
                "blocked or the chat may no longer exist."
            ),
        ) from exc
