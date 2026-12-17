"""initial auth schema

Revision ID: a1b2c3d4e5f6
Revises:
Create Date: 2026-12-15 10:00:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a1b2c3d4e5f6"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Create the user and admin authentication tables."""
    op.create_table(
        "admins",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("username", sa.String(length=100), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("is_owner", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "length(username) >= 2 AND length(username) <= 100",
            name="ck_admins_username_length",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("username"),
    )

    op.create_table(
        "users",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("telegram_id", sa.BigInteger(), nullable=True),
        sa.Column("google_sub", sa.String(length=255), nullable=True),
        sa.Column("google_email", sa.String(length=320), nullable=True),
        sa.Column("username", sa.String(length=255), nullable=True),
        sa.Column("first_name", sa.String(length=255), nullable=False),
        sa.Column("last_name", sa.String(length=255), nullable=True),
        sa.Column("language_code", sa.String(length=10), nullable=True),
        sa.Column("photo_url", sa.String(length=512), nullable=True),
        sa.Column("is_blocked", sa.Boolean(), nullable=False),
        sa.Column("last_active_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "telegram_id IS NOT NULL OR google_sub IS NOT NULL",
            name="ck_users_sign_in_method",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_users_google_email"), "users", ["google_email"], unique=False
    )
    op.create_index(
        op.f("ix_users_google_sub"), "users", ["google_sub"], unique=True
    )
    op.create_index(
        op.f("ix_users_telegram_id"), "users", ["telegram_id"], unique=True
    )

    op.create_table(
        "admin_refresh_tokens",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("_hashed_token", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("admin_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(["admin_id"], ["admins.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("_hashed_token"),
    )
    op.create_index(
        op.f("ix_admin_refresh_tokens_admin_id"),
        "admin_refresh_tokens",
        ["admin_id"],
        unique=False,
    )
    op.create_index(
        "ix_admin_refresh_tokens_expires_at",
        "admin_refresh_tokens",
        ["expires_at"],
        unique=False,
    )

    op.create_table(
        "user_refresh_tokens",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("_hashed_token", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("_hashed_token"),
    )
    op.create_index(
        op.f("ix_user_refresh_tokens_user_id"),
        "user_refresh_tokens",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        "ix_user_refresh_tokens_expires_at",
        "user_refresh_tokens",
        ["expires_at"],
        unique=False,
    )


def downgrade() -> None:
    """Drop the user and admin authentication tables."""
    op.drop_index(
        "ix_user_refresh_tokens_expires_at",
        table_name="user_refresh_tokens",
    )
    op.drop_index(
        op.f("ix_user_refresh_tokens_user_id"),
        table_name="user_refresh_tokens",
    )
    op.drop_table("user_refresh_tokens")

    op.drop_index(
        "ix_admin_refresh_tokens_expires_at",
        table_name="admin_refresh_tokens",
    )
    op.drop_index(
        op.f("ix_admin_refresh_tokens_admin_id"),
        table_name="admin_refresh_tokens",
    )
    op.drop_table("admin_refresh_tokens")

    op.drop_index(op.f("ix_users_telegram_id"), table_name="users")
    op.drop_index(op.f("ix_users_google_sub"), table_name="users")
    op.drop_index(op.f("ix_users_google_email"), table_name="users")
    op.drop_table("users")
    op.drop_table("admins")
