from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from domain.validators import AuthValidator, TextValidator


class AdminSchema(BaseModel):
    id: UUID = Field(
        description="Admin unique ID", examples=["123e4567-e89b-12d3-a456-426614174000"]
    )
    username: str = Field(
        min_length=2,
        max_length=100,
        pattern=r"^[A-Za-z0-9' -]+$",
        description="Admin username",
        examples=["admin"],
    )
    is_owner: bool = Field(description="Is owner", examples=[False])


class AdminCredentialsSchema(BaseModel):
    username: str = Field(
        min_length=2,
        max_length=100,
        pattern=r"^[A-Za-z0-9' -]+$",
        description="Admin username",
        examples=["admin"],
    )
    password: str = Field(
        min_length=8,
        max_length=128,
        description="Admin password (8+ chars, mixed case, digit)",
        examples=["Str0ngPass"],
    )

    @field_validator("username")
    @classmethod
    def validate_username(cls, value: str) -> str:
        return TextValidator.validate_username(value, field_username="Username")

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        return AuthValidator.validate_password_strength(value)


class AdminChangePasswordSchema(BaseModel):
    username: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
        pattern=r"^[A-Za-z0-9' -]+$",
        description="Target admin; omit to change the caller's own password",
        examples=["admin"],
    )
    old_password: str = Field(
        min_length=8,
        max_length=128,
        description="Current password",
        examples=["OldStr0ng1"],
    )
    new_password: str = Field(
        min_length=8,
        max_length=128,
        description="New password",
        examples=["NewStr0ng2"],
    )

    @field_validator("username")
    @classmethod
    def validate_username(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return TextValidator.validate_username(value, field_username="Username")

    @field_validator("old_password", "new_password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        return AuthValidator.validate_password_strength(value)


class TokenResponseSchema(BaseModel):
    access_token: str = Field(min_length=50, max_length=500)
    refresh_token: str = Field(min_length=50, max_length=500)
