from uuid import UUID

from sqlalchemy import delete, func, or_, select
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from adapters.database.models import UserModel, UserRefreshTokenModel
from adapters.database.repositories.crud import CrudRepository
from adapters.settings import settings
from domain.entities import User, UserRefreshToken
from domain.exceptions import DatabaseError
from domain.security import TokenManager
from ports.repositories import (
    UserRefreshTokenRepositoryInterface,
    UserRepositoryInterface,
)


class UserRepository(CrudRepository[UserModel, User], UserRepositoryInterface):
    model_class = UserModel
    entity_class = User

    def __init__(self, db: DatabaseManager) -> None:
        super().__init__(db)

    async def find_by_telegram_id(self, telegram_id: int) -> User | None:
        try:
            model = await self.db.scalar(
                select(self.model_class).where(
                    self.model_class.telegram_id == telegram_id
                )
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to find user by telegram id", cause=e) from e

    async def find_by_google_sub(self, google_sub: str) -> User | None:
        try:
            model = await self.db.scalar(
                select(self.model_class).where(
                    self.model_class.google_sub == google_sub
                )
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to find user by google sub", cause=e) from e

    async def find_by_id(self, user_id: UUID) -> User | None:
        try:
            model = await self.db.scalar(
                select(self.model_class).where(self.model_class.id == user_id)
            )
            return model.to_entity() if model else None
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to find user by id", cause=e) from e

    async def find_by_ids(self, user_ids: set[UUID]) -> list[User]:
        if not user_ids:
            return []
        try:
            result = await self.db.scalars(
                select(self.model_class).where(self.model_class.id.in_(user_ids))
            )
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as exc:
            raise DatabaseError("Failed to find users by ids", cause=exc) from exc

    async def update_by_telegram_id(
        self, telegram_id: int, **fields: object
    ) -> User | None:
        try:
            model = await self.db.scalar(
                select(self.model_class).where(
                    self.model_class.telegram_id == telegram_id
                )
            )
            if not model:
                return None
            for key, value in fields.items():
                if hasattr(model, key):
                    setattr(model, key, value)
            await self.db.flush()
            return model.to_entity()
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to update user", cause=e) from e

    async def update_by_id(self, user_id: UUID, **fields: object) -> User | None:
        try:
            model = await self.db.scalar(
                select(self.model_class).where(self.model_class.id == user_id)
            )
            if not model:
                return None
            for key, value in fields.items():
                if hasattr(model, key):
                    setattr(model, key, value)
            await self.db.flush()
            return model.to_entity()
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to update user by id", cause=e) from e

    async def delete_by_id(self, user_id: UUID) -> bool:
        try:
            result = await self.db.execute(
                delete(self.model_class).where(self.model_class.id == user_id)
            )
            await self.db.flush()
            return result.rowcount > 0
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to delete user", cause=e) from e

    def _build_search_filters(
        self,
        search: str | None,
        language_code: str | None,
        is_blocked: bool | None = None,
    ):
        filters = []
        if search:
            pattern = f"%{search.strip()}%"
            clauses = [
                self.model_class.username.ilike(pattern),
                self.model_class.first_name.ilike(pattern),
                self.model_class.last_name.ilike(pattern),
                (
                    self.model_class.first_name
                    + " "
                    + func.coalesce(self.model_class.last_name, "")
                ).ilike(pattern),
                self.model_class.google_email.ilike(pattern),
            ]
            try:
                clauses.append(self.model_class.id == UUID(search.strip()))
            except ValueError:
                pass
            if search.strip().isdigit():
                try:
                    clauses.append(
                        self.model_class.telegram_id == int(search.strip())
                    )
                except ValueError:
                    pass
            filters.append(or_(*clauses))
        if language_code:
            filters.append(self.model_class.language_code == language_code)
        if is_blocked is not None:
            filters.append(self.model_class.is_blocked == is_blocked)
        return filters

    _SORTABLE_COLUMNS = {
        "created_at": "created_at",
        "last_active_at": "last_active_at",
        "first_name": "first_name",
        "username": "username",
    }

    async def search(
        self,
        skip: int = 0,
        limit: int = 100,
        search: str | None = None,
        language_code: str | None = None,
        is_blocked: bool | None = None,
        sort_by: str | None = None,
        sort_order: str = "desc",
    ) -> list[User]:
        try:
            filters = self._build_search_filters(search, language_code, is_blocked)
            stmt = select(self.model_class)
            if filters:
                stmt = stmt.where(*filters)

            column_name = self._SORTABLE_COLUMNS.get(sort_by) if sort_by else None
            if column_name:
                column = getattr(self.model_class, column_name)
                stmt = stmt.order_by(
                    column.desc() if sort_order == "desc" else column.asc()
                )
            else:
                stmt = stmt.order_by(self.model_class.created_at.desc())

            stmt = stmt.order_by(self.model_class.id.desc()).offset(skip).limit(limit)
            result = await self.db.scalars(stmt)
            return [model.to_entity() for model in result.all()]
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to search users", cause=e) from e

    async def count_search(
        self,
        search: str | None = None,
        language_code: str | None = None,
        is_blocked: bool | None = None,
    ) -> int:
        try:
            filters = self._build_search_filters(search, language_code, is_blocked)
            stmt = select(func.count()).select_from(self.model_class)
            if filters:
                stmt = stmt.where(*filters)
            result = await self.db.scalar(stmt)
            return int(result or 0)
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to count users", cause=e) from e


class UserRefreshTokenRepository(UserRefreshTokenRepositoryInterface):
    model_class = UserRefreshTokenModel

    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    async def save(self, user_id: UUID, token: str) -> None:
        try:
            days_valid = settings.JWT_TOKEN_SETTINGS.REFRESH_KEY_TIMEDELTA_MINUTES // (
                24 * 60
            )
            days_valid = max(days_valid, 1)
            model = self.model_class.create(
                user_id=user_id,
                days_valid=days_valid,
                token=token,
            )
            self.db.add(model)
            await self.db.flush()
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to save user refresh token", cause=e) from e

    async def find_by_token(self, token: str) -> UserRefreshToken | None:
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
            raise DatabaseError("Failed to find user refresh token", cause=e) from e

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
            raise DatabaseError("Failed to delete user refresh token", cause=e) from e

    async def delete_by_user_id(self, user_id: UUID) -> bool:
        try:
            result = await self.db.execute(
                delete(self.model_class).where(self.model_class.user_id == user_id)
            )
            await self.db.flush()
            return result.rowcount > 0
        except SQLAlchemyError as e:
            raise DatabaseError(
                "Failed to delete user refresh tokens by user id", cause=e
            ) from e
