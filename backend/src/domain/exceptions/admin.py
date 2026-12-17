class AdminNotFoundError(LookupError):
    def __init__(self, message: str = "Admin not found"):
        super().__init__(message)


class AdminAlreadyExistsError(ValueError):
    def __init__(self, message: str = "Admin already exists"):
        super().__init__(message)


class InvalidCredentialsError(ValueError):
    def __init__(self, message: str = "Invalid username or password"):
        super().__init__(message)


class InvalidPasswordError(ValueError):
    def __init__(self, message: str = "Invalid password"):
        super().__init__(message)


class InvalidRefreshTokenError(ValueError):
    def __init__(self, message: str = "Invalid or expired refresh token"):
        super().__init__(message)
