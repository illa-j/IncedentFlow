class ValidationError(ValueError):
    def __init__(self, field: str, message: str):
        self.field = field
        self.message = message
        super().__init__(f"{field}: {message}")


class PasswordValidationError(ValidationError):
    def __init__(self, message: str):
        super().__init__(field="password", message=message)


class UsernameValidationError(ValidationError):
    def __init__(self, message: str):
        super().__init__(field="username", message=message)
