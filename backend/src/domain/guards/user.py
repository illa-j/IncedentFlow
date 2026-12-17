from domain.entities import User
from domain.exceptions import UserBlockedError, UserNotFoundError


def require_verified_user(user: User | None) -> User:
    if user is None:
        raise UserNotFoundError
    if user.is_blocked:
        raise UserBlockedError
    return user
