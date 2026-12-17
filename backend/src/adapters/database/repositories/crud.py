import builtins
import uuid
from typing import Any, Protocol

from sqlalchemy import delete, func, select
from sqlalchemy.exc import SQLAlchemyError

from adapters.database.database_manager import DatabaseManager
from domain.exceptions import DatabaseError
from ports.repositories import CrudRepositoryInterface


class OrmModel(Protocol):
    id: Any

    def to_entity(self) -> Any: ...

    @classmethod
    def from_entity(cls, entity: Any, /) -> Any: ...


class CrudRepository[ModelT: OrmModel, EntityT](CrudRepositoryInterface[EntityT]):
    model_class: type[ModelT]
    entity_class: type[EntityT]

    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    def _to_entity(self, model: ModelT) -> EntityT:
        return model.to_entity()

    async def create(self, instance: EntityT) -> EntityT:
        try:
            model = self.model_class.from_entity(instance)
            self.db.add(model)
            await self.db.flush()
            return model.to_entity()
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to create record", cause=e) from e

    async def get_by_id(self, record_id: uuid.UUID | int) -> EntityT | None:
        try:
            model = await self.db.scalar(
                select(self.model_class).where(self.model_class.id == record_id)
            )
            return self._to_entity(model) if model else None
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to get record by id", cause=e) from e

    async def list(
        self,
        skip: int = 0,
        limit: int = 100,
    ) -> builtins.list[EntityT]:
        try:
            result = await self.db.scalars(
                select(self.model_class).offset(skip).limit(limit)
            )
            return [self._to_entity(model) for model in result.all()]
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to list records", cause=e) from e

    async def count(self) -> int:
        try:
            return (
                await self.db.scalar(select(func.count()).select_from(self.model_class))
                or 0
            )
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to count records", cause=e) from e

    async def update(self, instance: EntityT, **kwargs: object) -> EntityT:
        return await self.update_instance(instance, **kwargs)

    async def update_instance(self, instance: EntityT, **kwargs: object) -> EntityT:
        try:
            record_id = getattr(instance, "id", None)
            if record_id is None:
                raise DatabaseError("Failed to update record: instance has no id")
            model = await self.db.get(self.model_class, record_id)
            if model is None:
                raise DatabaseError("Failed to update record: not found")
            for field, value in kwargs.items():
                setattr(model, field, value)
            await self.db.flush()
            return model.to_entity()
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to update record", cause=e) from e

    async def delete(self, record_id: uuid.UUID | int) -> bool:
        try:
            result = await self.db.execute(
                delete(self.model_class).where(self.model_class.id == record_id)
            )
            await self.db.flush()
            return result.rowcount > 0
        except SQLAlchemyError as e:
            raise DatabaseError("Failed to delete record", cause=e) from e


