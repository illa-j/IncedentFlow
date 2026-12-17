class PermissionDeniedError(PermissionError):
    def __init__(self, message: str = "Not enough permissions"):
        super().__init__(message)


class OwnerRequiredError(PermissionDeniedError):
    def __init__(self, message: str = "Only the owner can perform this action"):
        super().__init__(message)
