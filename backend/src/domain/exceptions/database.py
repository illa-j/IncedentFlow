class DatabaseError(OSError):
    def __init__(
        self, message: str = "Database operation failed", cause: Exception | None = None
    ):
        super().__init__(message)
        self.cause = cause
