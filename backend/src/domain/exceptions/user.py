class UserAlreadyExistsError(ValueError):
    def __init__(self, message: str = "User already exists"):
        super().__init__(message)


class UserNotFoundError(LookupError):
    def __init__(self, message: str = "User not found"):
        super().__init__(message)


class TelegramAuthError(ValueError):
    def __init__(self, message: str = "Invalid Telegram auth data"):
        super().__init__(message)


class GoogleAuthError(ValueError):
    def __init__(self, message: str = "Invalid Google credential"):
        super().__init__(message)


class UserBlockedError(LookupError):
    def __init__(self, message: str = "Your account is blocked"):
        super().__init__(message)
