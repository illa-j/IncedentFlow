import builtins
from abc import ABC, abstractmethod
from uuid import UUID


class CrudRepositoryInterface[EntityT](ABC):
    @abstractmethod
    async def create(self, instance: EntityT) -> EntityT: ...

    @abstractmethod
    async def get_by_id(self, record_id: UUID) -> EntityT | None: ...

    @abstractmethod
    async def list(
        self, skip: int = 0, limit: int = 100
    ) -> builtins.list[EntityT]: ...

    @abstractmethod
    async def count(self) -> int: ...

    @abstractmethod
    async def update(self, instance: EntityT, **kwargs: object) -> EntityT: ...

    @abstractmethod
    async def delete(self, record_id: UUID) -> bool: ...
