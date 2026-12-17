import re

from domain.exceptions import UsernameValidationError


class TextValidator:
    @staticmethod
    def validate_username(
        value: str,
        min_length: int = 2,
        max_length: int = 100,
        field_username: str = "Username",
        allow_none: bool = False,
    ) -> str:
        if value is None:
            raise UsernameValidationError(f"{field_username} cannot be None.")

        stripped = value.strip()
        if not stripped:
            raise UsernameValidationError(f"{field_username} cannot be empty.")

        if len(stripped) < min_length:
            raise UsernameValidationError(
                f"{field_username} must contain at least {min_length} characters."
            )

        if len(stripped) > max_length:
            raise UsernameValidationError(
                f"{field_username} must not exceed {max_length} characters."
            )

        if not re.fullmatch(r"[A-Za-z0-9' -]+", stripped):
            raise UsernameValidationError(
                f"{field_username} may contain only letters, digits, spaces, "
                "apostrophes, and hyphens."
            )

        return stripped
