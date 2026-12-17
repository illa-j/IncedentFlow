from abc import ABC, abstractmethod

from domain.entities import GoogleAccountData


class GoogleVerifierInterface(ABC):
    """Verifies a Google Identity Services ID token."""

    @abstractmethod
    async def verify(self, credential: str) -> GoogleAccountData: ...
