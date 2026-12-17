import re

from domain.exceptions import PasswordValidationError


class AuthValidator:
    @staticmethod
    def validate_password_strength(password: str) -> str:
        if len(password) < 8:
            raise PasswordValidationError(
                "Password must contain at least 8 characters."
            )
        if len(password) > 128:
            raise PasswordValidationError("Password must not exceed 128 characters.")
        if not re.search(r"[A-Z]", password):
            raise PasswordValidationError(
                "Password must contain at least one uppercase letter."
            )
        if not re.search(r"[a-z]", password):
            raise PasswordValidationError(
                "Password must contain at least one lowercase letter."
            )
        if not re.search(r"\d", password):
            raise PasswordValidationError("Password must contain at least one digit.")
        return password
