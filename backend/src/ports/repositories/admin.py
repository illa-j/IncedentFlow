from abc import abstractmethod

from domain.entities import Admin
from ports.repositories.crud import CrudRepositoryInterface


class AdminRepositoryInterface(CrudRepositoryInterface[Admin]):
    @abstractmethod
    async def find_by_username(self, username: str) -> Admin | None: ...

    @abstractmethod
    async def update_password(self, username: str, new_password: str) -> bool: ...
