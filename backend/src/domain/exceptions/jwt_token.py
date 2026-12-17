class InvalidTokenError(ValueError):
    def __init__(self, message: str = "Invalid token"):
        super().__init__(message)


class TokenExpiredError(ValueError):
    def __init__(self, message: str = "Token has expired"):
        super().__init__(message)
