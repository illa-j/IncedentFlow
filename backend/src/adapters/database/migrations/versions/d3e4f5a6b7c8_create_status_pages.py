"""create status pages

Revision ID: d3e4f5a6b7c8
Revises: c2d3e4f5a6b7
Create Date: 2026-12-17 10:10:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "d3e4f5a6b7c8"
down_revision: str | Sequence[str] | None = "c2d3e4f5a6b7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "status_pages",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("slug", sa.String(length=64), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False),
        sa.Column("description", sa.String(length=500), nullable=True),
        sa.Column(
            "is_public",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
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
            "length(trim(title)) >= 1 AND length(title) <= 120",
            name="ck_status_pages_title_length",
        ),
        sa.CheckConstraint(
            "slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'",
            name="ck_status_pages_slug_format",
        ),
        sa.CheckConstraint(
            "description IS NULL OR length(description) <= 500",
            name="ck_status_pages_description_length",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_status_pages_user_id"),
        "status_pages",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_status_pages_slug"),
        "status_pages",
        ["slug"],
        unique=True,
    )

    op.create_table(
        "status_page_monitors",
        sa.Column("status_page_id", sa.UUID(), nullable=False),
        sa.Column("monitor_id", sa.UUID(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["status_page_id"], ["status_pages.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["monitor_id"], ["monitors.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("status_page_id", "monitor_id"),
    )
    op.create_index(
        "ix_status_page_monitors_monitor_id",
        "status_page_monitors",
        ["monitor_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_status_page_monitors_monitor_id",
        table_name="status_page_monitors",
    )
    op.drop_table("status_page_monitors")
    op.drop_index(op.f("ix_status_pages_slug"), table_name="status_pages")
    op.drop_index(op.f("ix_status_pages_user_id"), table_name="status_pages")
    op.drop_table("status_pages")
