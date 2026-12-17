from uuid import UUID

from sqlalchemy import delete, select
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import AdminModel, AdminRefreshTokenModel
from adapters.database.repositories.crud import CrudRepository
from adapters.settings import settings
from domain.entities import Admin, AdminRefreshToken
from domain.exceptions import DatabaseError
from domain.security import TokenManager
from ports.repositories import (
    AdminRefreshTokenRepositoryInterface,
    AdminRepositoryInterface,
)


class AdminRepository(CrudRepository[AdminModel, Admin], AdminRepositoryInterface):
    model_class = AdminModel
    entity_class = Admin

    def __init__(self, db: DatabaseManager) -> None:
        super().__init__(db)

    async def find_by_username(self, username: str) -> Admin | None:
        try:
            model = await self.db.scalar(
                select(self.model_class).where(self.model_class.username == username)
            )
            return self._to_entity(model) if model else None
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to find admin by username", cause=e) from e

    async def update_password(self, username: str, new_password: str) -> bool:
        try:
            admin = await self.db.scalar(
                select(self.model_class).where(self.model_class.username == username)
            )
            if admin is not None:
                admin.password = new_password
                await self.db.flush()
                return True
            return False
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to update password", cause=e) from e


class AdminRefreshTokenRepository(AdminRefreshTokenRepositoryInterface):
    model_class = AdminRefreshTokenModel

    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def save(self, admin_id: UUID, token: str) -> None:
        try:
            days_valid = settings.JWT_TOKEN_SETTINGS.REFRESH_KEY_TIMEDELTA_MINUTES // (
                24 * 60
            )
            days_valid = max(days_valid, 1)
            model = self.model_class.create(
                admin_id=admin_id,
                days_valid=days_valid,
                token=token,
            )
            self.db.add(model)
            await self.db.flush()
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to save refresh token", cause=e) from e

    async def find_by_token(self, token: str) -> AdminRefreshToken | None:
        try:
            hashed = TokenManager.hash_token(token)
            result = await self.db.scalars(
                select(self.model_class).where(
                    self.model_class._hashed_token == hashed
                )
            )
            record = result.first()
            return record.to_entity() if record else None
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to find refresh token", cause=e) from e

    async def delete_by_token(self, token: str) -> bool:
        try:
            hashed = TokenManager.hash_token(token)
            result = await self.db.execute(
                delete(self.model_class)
                .where(self.model_class._hashed_token == hashed)
                .execution_options(synchronize_session=False)
            )
            await self.db.flush()
            return int(result.rowcount or 0) == 1
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to delete refresh token", cause=e) from e

    async def delete_by_admin_id(self, admin_id: UUID) -> bool:
        try:
            result = await self.db.execute(
                delete(self.model_class).where(self.model_class.admin_id == admin_id)
            )
            await self.db.flush()
            return result.rowcount > 0
        except SQLAlchemyError as e:
            raise DatabaseError(
                "Failed to delete refresh tokens by admin id", cause=e
            ) from e
