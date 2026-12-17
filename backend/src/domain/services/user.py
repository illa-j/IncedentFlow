import uuid
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime
from uuid import UUID

from domain.entities import GoogleAccountData, TelegramUserData, TokenResponse, User
from domain.exceptions import (
    GoogleAuthError,
    InvalidRefreshTokenError,
    TelegramAuthError,
    UserAlreadyExistsError,
    UserBlockedError,
    UserNotFoundError,
    ValidationError,
)
from domain.security import TokenManager
from domain.services.telegram_auth import (
    verify_webapp_init_data,
    verify_widget_payload,
)
from ports.repositories import (
    UserRefreshTokenRepositoryInterface,
    UserRepositoryInterface,
)
from ports.services import UserServiceInterface
from ports.tokens import JwtProviderInterface

# Session marker used by MiniApp logins. It survives refresh rotation.
SESSION_VIA_MINIAPP = "miniapp"


class UserService(UserServiceInterface):
    def __init__(
        self,
        user_repo: UserRepositoryInterface,
        jwt_provider: JwtProviderInterface,
        user_refresh_repo: UserRefreshTokenRepositoryInterface | None = None,
        telegram_replay_guard: Callable[[str], Awaitable[bool]] | None = None,
    ) -> None:
        self.user_repo = user_repo
        self.jwt_provider = jwt_provider
        self.user_refresh_repo = user_refresh_repo
        # Returns False when this exact signed payload was already consumed.
        self.telegram_replay_guard = telegram_replay_guard

    async def register(self, telegram_user: TelegramUserData) -> User:
        existing_user = await self.user_repo.find_by_telegram_id(
            telegram_user.telegram_id
        )
        if existing_user:
            raise UserAlreadyExistsError

        user = User(
            id=uuid.uuid7(),
            telegram_id=telegram_user.telegram_id,
            username=telegram_user.username,
            first_name=telegram_user.first_name,
            last_name=telegram_user.last_name,
            language_code=telegram_user.language_code,
            photo_url=telegram_user.photo_url,
            registered_at=None,
            last_active_at=None,
        )
        return await self.user_repo.create(user)

    def _verify_telegram_data(self, data: dict, bot_tokens: list[str]) -> int:
        return verify_widget_payload(data, bot_tokens)

    async def _sync_telegram_photo(self, user: User, data: dict) -> User:
        new_photo_url = data.get("photo_url")
        if new_photo_url is None or new_photo_url == user.photo_url:
            return user
        if len(new_photo_url) > 512:
            new_photo_url = new_photo_url[:512]
        updated = await self.user_repo.update_by_telegram_id(
            int(user.telegram_id), photo_url=new_photo_url
        )
        return updated or user

    async def _issue_tokens(self, user: User, via: str | None = None) -> TokenResponse:
        token_data = {"sub": str(user.id)}
        if via:
            token_data["via"] = via
        refresh_token = self.jwt_provider.create_refresh_token(token_data)

        access_token = self.jwt_provider.create_access_token(
            {**token_data, "session": TokenManager.hash_token(refresh_token)}
        )

        if self.user_refresh_repo:
            await self.user_refresh_repo.save(user.id, refresh_token)

        return TokenResponse(access_token=access_token, refresh_token=refresh_token)

    def _require_active(self, user: User | None) -> User:
        if not user:
            raise UserNotFoundError
        if user.is_blocked:
            raise UserBlockedError
        return user

    async def _consume_telegram_payload(self, data: dict) -> None:
        if self.telegram_replay_guard is None:
            return
        if not await self.telegram_replay_guard(str(data["hash"])):
            raise TelegramAuthError("Telegram auth data was already used")

    async def login_via_telegram(
        self, data: dict, bot_tokens: list[str]
    ) -> TokenResponse:
        """Sign in or register from a verified website Login Widget payload."""
        telegram_id = self._verify_telegram_data(data, bot_tokens)
        await self._consume_telegram_payload(data)

        user = await self.user_repo.find_by_telegram_id(telegram_id)
        if user is None:
            try:
                user = await self.register(
                    TelegramUserData(
                        telegram_id=telegram_id,
                        username=data.get("username"),
                        first_name=data.get("first_name") or "",
                        last_name=data.get("last_name"),
                        language_code=None,
                        photo_url=data.get("photo_url"),
                    )
                )
            except UserAlreadyExistsError:
                user = await self.user_repo.find_by_telegram_id(telegram_id)
        user = self._require_active(user)
        user = await self._sync_telegram_photo(user, data)

        return await self._issue_tokens(user)

    async def login_via_webapp(
        self, init_data: str, bot_tokens: list[str]
    ) -> TokenResponse:
        """Sign in from raw MiniApp ``initData``, creating the account if needed."""
        data = verify_webapp_init_data(init_data, bot_tokens)
        await self._consume_telegram_payload(data)

        telegram_id = int(data["id"])
        user = await self.user_repo.find_by_telegram_id(telegram_id)
        if user is None:
            profile = data.get("user") or {}
            try:
                user = await self.register(
                    TelegramUserData(
                        telegram_id=telegram_id,
                        username=profile.get("username"),
                        first_name=profile.get("first_name") or "",
                        last_name=profile.get("last_name"),
                        language_code=profile.get("language_code"),
                        photo_url=profile.get("photo_url"),
                    )
                )
            except UserAlreadyExistsError:
                user = await self.user_repo.find_by_telegram_id(telegram_id)
        user = self._require_active(user)
        user = await self._sync_telegram_photo(user, data.get("user") or {})

        return await self._issue_tokens(user, via=SESSION_VIA_MINIAPP)

    @staticmethod
    def _names_from_google(account: GoogleAccountData) -> tuple[str, str | None]:
        first = (account.given_name or "").strip()
        last = (account.family_name or "").strip() or None
        if not first and account.name:
            parts = account.name.strip().split()
            if parts:
                first = parts[0]
                if len(parts) > 1 and not last:
                    last = " ".join(parts[1:])
        if not first and account.email:
            first = account.email.split("@")[0]
        return first or "Google user", last

    async def _refresh_google_photo(
        self, user: User, account: GoogleAccountData
    ) -> User:
        new_photo_url = (account.picture or "")[:512] or None
        if new_photo_url is None or new_photo_url == user.photo_url:
            return user
        updated = await self.user_repo.update_by_id(user.id, photo_url=new_photo_url)
        return updated or user

    async def login_via_google(self, account: GoogleAccountData) -> TokenResponse:
        if not account.sub:
            raise GoogleAuthError("Google credential has no subject")

        user = await self.user_repo.find_by_google_sub(account.sub)
        if user:
            user = self._require_active(user)
            user = await self._refresh_google_photo(user, account)
            return await self._issue_tokens(user)

        first_name, last_name = self._names_from_google(account)
        photo_url = (account.picture or "")[:512] or None
        user = User(
            id=uuid.uuid7(),
            telegram_id=None,
            username=None,
            first_name=first_name[:255],
            last_name=last_name[:255] if last_name else None,
            language_code=None,
            photo_url=photo_url,
            registered_at=None,
            last_active_at=None,
            google_sub=account.sub,
            google_email=account.email,
        )
        user = await self.user_repo.create(user)
        return await self._issue_tokens(user)

    async def refresh(self, refresh_token: str) -> TokenResponse:
        """Rotate a refresh token into a fresh pair.

        The database row is the source of truth. A valid signature whose row is
        gone means the token was already rotated, so the whole family is revoked
        instead of being accepted twice.
        """
        if self.user_refresh_repo is None:
            raise InvalidRefreshTokenError("Refresh is not available")

        payload = self.jwt_provider.decode_refresh_token(refresh_token)
        try:
            user_id = UUID(str(payload.get("sub")))
        except (TypeError, ValueError) as e:
            raise InvalidRefreshTokenError from e

        stored = await self.user_refresh_repo.find_by_token(refresh_token)
        if stored is None:
            await self.user_refresh_repo.delete_by_user_id(user_id)
            raise InvalidRefreshTokenError("Refresh token has already been used")

        expires_at = stored.expires_at
        if expires_at is not None:
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=UTC)
            if expires_at <= datetime.now(UTC):
                await self.user_refresh_repo.delete_by_token(refresh_token)
                raise InvalidRefreshTokenError("Refresh token has expired")

        user = self._require_active(await self.user_repo.find_by_id(user_id))
        if not await self.user_refresh_repo.delete_by_token(refresh_token):
            await self.user_refresh_repo.delete_by_user_id(user_id)
            raise InvalidRefreshTokenError("Refresh token has already been used")

        via = payload.get("via")
        return await self._issue_tokens(user, via=str(via) if via else None)

    async def logout(self, refresh_token: str) -> None:
        if self.user_refresh_repo is None:
            return
        await self.user_refresh_repo.delete_by_token(refresh_token)

    async def link_telegram(
        self, user_id: UUID, data: dict, bot_tokens: list[str]
    ) -> User:
        telegram_id = self._verify_telegram_data(data, bot_tokens)
        await self._consume_telegram_payload(data)

        existing = await self.user_repo.find_by_telegram_id(telegram_id)
        if existing and existing.id != user_id:
            raise UserAlreadyExistsError(
                "This Telegram account is already linked to another user"
            )

        user = self._require_active(await self.user_repo.find_by_id(user_id))
        if user.telegram_id == telegram_id:
            return user
        if user.telegram_id is not None:
            raise ValidationError(
                "telegram",
                "Another Telegram account is already linked. Unlink it first.",
            )

        fields: dict = {"telegram_id": telegram_id}
        if data.get("username") and not user.username:
            fields["username"] = data["username"]
        new_photo_url = data.get("photo_url")
        if new_photo_url is not None and new_photo_url != user.photo_url:
            fields["photo_url"] = new_photo_url[:512]
        updated = await self.user_repo.update_by_id(user_id, **fields)
        if not updated:
            raise UserNotFoundError
        return updated

    async def link_google(self, user_id: UUID, account: GoogleAccountData) -> User:
        if not account.sub:
            raise GoogleAuthError("Google credential has no subject")

        existing = await self.user_repo.find_by_google_sub(account.sub)
        if existing and existing.id != user_id:
            raise UserAlreadyExistsError(
                "This Google account is already linked to another user"
            )

        user = self._require_active(await self.user_repo.find_by_id(user_id))
        if user.google_sub == account.sub:
            return user
        if user.google_sub is not None:
            raise ValidationError(
                "google", "Another Google account is already linked. Unlink it first."
            )

        photo_url = (account.picture or "")[:512] or None
        fields: dict = {
            "google_sub": account.sub,
            "google_email": account.email,
        }
        if photo_url and user.photo_url != photo_url:
            fields["photo_url"] = photo_url
        updated = await self.user_repo.update_by_id(user_id, **fields)
        if not updated:
            raise UserNotFoundError
        return updated

    async def unlink_telegram(self, user_id: UUID) -> User:
        user = self._require_active(await self.user_repo.find_by_id(user_id))
        if user.telegram_id is None:
            raise ValidationError("telegram", "Telegram is not linked")
        if user.google_sub is None:
            raise ValidationError("telegram", "Cannot unlink the last sign-in method")
        updated = await self.user_repo.update_by_id(user_id, telegram_id=None)
        if not updated:
            raise UserNotFoundError
        return updated

    async def unlink_google(self, user_id: UUID) -> User:
        user = self._require_active(await self.user_repo.find_by_id(user_id))
        if user.google_sub is None:
            raise ValidationError("google", "Google is not linked")
        if user.telegram_id is None:
            raise ValidationError("google", "Cannot unlink the last sign-in method")
        updated = await self.user_repo.update_by_id(
            user_id, google_sub=None, google_email=None
        )
        if not updated:
            raise UserNotFoundError
        return updated

    async def delete_account(self, user_id: UUID) -> None:
        user = await self.user_repo.find_by_id(user_id)
        if not user:
            raise UserNotFoundError

        if self.user_refresh_repo:
            await self.user_refresh_repo.delete_by_user_id(user_id)

        deleted = await self.user_repo.delete_by_id(user_id)
        if not deleted:
            raise UserNotFoundError

    async def get_user(self, user_id: UUID) -> User:
        user = await self.user_repo.find_by_id(user_id)
        if not user:
            raise UserNotFoundError
        return user

    async def get_user_by_telegram_id(self, telegram_id: int) -> User | None:
        return await self.user_repo.find_by_telegram_id(telegram_id)

    async def update_last_active(
        self, telegram_id: int, now: datetime | None = None
    ) -> None:
        if now is None:
            now = datetime.now(UTC)
        await self.user_repo.update_by_telegram_id(telegram_id, last_active_at=now)

    async def update_last_active_by_id(
        self, user_id: UUID, now: datetime | None = None
    ) -> None:
        if now is None:
            now = datetime.now(UTC)
        await self.user_repo.update_by_id(user_id, last_active_at=now)
