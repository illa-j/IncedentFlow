class ConflictError(ValueError):
    def __init__(self, message: str = "Resource conflict"):
        super().__init__(message)
