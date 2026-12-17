from abc import ABC, abstractmethod


class UnitOfWorkInterface(ABC):
    @abstractmethod
    async def commit(self) -> None: ...

    @abstractmethod
    async def rollback(self) -> None: ...
