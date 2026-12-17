import logging
from datetime import UTC, datetime
from uuid import UUID

from domain.entities import Admin, TokenResponse
from domain.exceptions import (
    AdminAlreadyExistsError,
    AdminNotFoundError,
    InvalidCredentialsError,
    InvalidPasswordError,
    InvalidRefreshTokenError,
    PermissionDeniedError,
)
from domain.security import TokenManager
from ports.repositories import (
    AdminRefreshTokenRepositoryInterface,
    AdminRepositoryInterface,
)
from ports.security import PasswordHasherInterface
from ports.services import AdminServiceInterface
from ports.tokens import JwtProviderInterface

logger = logging.getLogger(__name__)


class AdminService(AdminServiceInterface):
    def __init__(
        self,
        admin_repo: AdminRepositoryInterface,
        refresh_token_repo: AdminRefreshTokenRepositoryInterface,
        jwt_provider: JwtProviderInterface,
        password_hasher: PasswordHasherInterface,
    ) -> None:
        self.admin_repo = admin_repo
        self.refresh_token_repo = refresh_token_repo
        self.jwt_provider = jwt_provider
        self.password_hasher = password_hasher

    async def login(self, credentials: Admin) -> TokenResponse:
        if not credentials.username or not credentials.password:
            raise InvalidCredentialsError

        admin = await self.admin_repo.find_by_username(credentials.username)
        if not admin or not admin.hashed_password:
            raise InvalidCredentialsError

        if not self.password_hasher.verify_password(
            credentials.password, admin.hashed_password
        ):
            raise InvalidCredentialsError

        if admin.id is None:
            raise InvalidCredentialsError

        token_data = {"sub": admin.username, "admin_id": str(admin.id)}
        refresh_token = self.jwt_provider.create_refresh_token(token_data)
        access_token = self.jwt_provider.create_access_token(
            {**token_data, "session": TokenManager.hash_token(refresh_token)}
        )

        await self.refresh_token_repo.save(admin.id, refresh_token)

        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
        )

    async def refresh(self, refresh_token: str) -> TokenResponse:
        payload = self.jwt_provider.decode_refresh_token(refresh_token)
        admin_id = payload.get("admin_id")
        if not admin_id:
            raise InvalidRefreshTokenError

        try:
            uid = UUID(str(admin_id))
        except ValueError as e:
            raise InvalidRefreshTokenError from e

        stored = await self.refresh_token_repo.find_by_token(refresh_token)
        if stored is None:
            await self.refresh_token_repo.delete_by_admin_id(uid)
            raise InvalidRefreshTokenError("Refresh token has already been used")

        expires_at = stored.expires_at
        if expires_at is not None:
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=UTC)
            if expires_at <= datetime.now(UTC):
                await self.refresh_token_repo.delete_by_token(refresh_token)
                raise InvalidRefreshTokenError("Refresh token has expired")

        admin = await self.admin_repo.get_by_id(uid)
        if not admin or admin.id is None:
            raise InvalidRefreshTokenError

        if not await self.refresh_token_repo.delete_by_token(refresh_token):
            await self.refresh_token_repo.delete_by_admin_id(uid)
            raise InvalidRefreshTokenError("Refresh token has already been used")

        token_data = {"sub": admin.username, "admin_id": str(admin.id)}
        new_refresh = self.jwt_provider.create_refresh_token(token_data)
        new_access = self.jwt_provider.create_access_token(
            {**token_data, "session": TokenManager.hash_token(new_refresh)}
        )

        await self.refresh_token_repo.save(admin.id, new_refresh)

        return TokenResponse(access_token=new_access, refresh_token=new_refresh)

    async def logout(self, username: str, refresh_token: str) -> bool:
        admin = await self.admin_repo.find_by_username(username)
        if not admin:
            return False
        return await self.refresh_token_repo.delete_by_token(refresh_token)

    async def change_password(self, data: Admin, actor_username: str = "") -> None:
        """Change a password, then revoke every session that used the old one.

        Changing your own password is always allowed; changing somebody else's
        requires the actor to be the owner. An empty actor is denied so a caller
        cannot skip the check by forgetting the argument.
        """
        if not data.username or not data.password or not data.new_password:
            raise AdminNotFoundError

        if not actor_username:
            raise PermissionDeniedError("Authenticated admin is required")

        target_is_self = actor_username == data.username
        if not target_is_self:
            actor = await self.admin_repo.find_by_username(actor_username)
            if actor is None or not actor.is_owner:
                raise PermissionDeniedError(
                    "Only the owner can change another admin's password"
                )

        admin = await self.admin_repo.find_by_username(data.username)
        if not admin or not admin.hashed_password:
            raise AdminNotFoundError

        if not target_is_self and admin.is_owner:
            raise PermissionDeniedError(
                "The owner's password can only be changed by the owner"
            )

        if not self.password_hasher.verify_password(
            data.password, admin.hashed_password
        ):
            raise InvalidPasswordError

        await self.admin_repo.update_password(data.username, data.new_password)
        if admin.id is not None:
            await self.refresh_token_repo.delete_by_admin_id(admin.id)
        logger.info(
            "admin_password_changed actor=%s target=%s", actor_username, data.username
        )

    async def find_by_username(self, username: str) -> Admin | None:
        return await self.admin_repo.find_by_username(username)

    async def create(self, credentials: Admin) -> Admin:
        if not credentials.username or not credentials.password:
            raise AdminAlreadyExistsError

        existing = await self.admin_repo.find_by_username(credentials.username)
        if existing:
            raise AdminAlreadyExistsError

        return await self.admin_repo.create(credentials)

    async def list_admins(self, skip: int = 0, limit: int = 100) -> list[Admin]:
        return await self.admin_repo.list(skip=skip, limit=limit)

    async def get_admin(self, admin_id: str) -> Admin:
        try:
            uid = UUID(admin_id)
        except ValueError as e:
            raise AdminNotFoundError from e
        admin = await self.admin_repo.get_by_id(uid)
        if not admin:
            raise AdminNotFoundError
        return admin

    async def delete_admin(self, admin_id: str) -> None:
        try:
            uid = UUID(admin_id)
        except ValueError as e:
            raise AdminNotFoundError from e
        admin = await self.admin_repo.get_by_id(uid)
        if not admin:
            raise AdminNotFoundError
        await self.refresh_token_repo.delete_by_admin_id(uid)
        await self.admin_repo.delete(uid)
