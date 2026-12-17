"""create monitoring tables

Revision ID: b1c2d3e4f5a6
Revises: a1b2c3d4e5f6
Create Date: 2026-12-17 10:00:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "b1c2d3e4f5a6"
down_revision: str | Sequence[str] | None = "a1b2c3d4e5f6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "monitors",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("url", sa.String(length=2048), nullable=False),
        sa.Column(
            "method", sa.String(length=8), server_default="GET", nullable=False
        ),
        sa.Column(
            "expected_status",
            sa.SmallInteger(),
            server_default="200",
            nullable=False,
        ),
        sa.Column(
            "interval_seconds",
            sa.Integer(),
            server_default="60",
            nullable=False,
        ),
        sa.Column(
            "timeout_seconds",
            sa.Integer(),
            server_default="10",
            nullable=False,
        ),
        sa.Column(
            "is_active",
            sa.Boolean(),
            server_default=sa.text("true"),
            nullable=False,
        ),
        sa.Column(
            "status",
            sa.String(length=16),
            server_default="pending",
            nullable=False,
        ),
        sa.Column(
            "consecutive_failures",
            sa.Integer(),
            server_default="0",
            nullable=False,
        ),
        sa.Column(
            "failure_threshold",
            sa.Integer(),
            server_default="2",
            nullable=False,
        ),
        sa.Column("last_status_code", sa.Integer(), nullable=True),
        sa.Column("last_latency_ms", sa.Integer(), nullable=True),
        sa.Column("last_error", sa.String(length=255), nullable=True),
        sa.Column(
            "last_checked_at", sa.DateTime(timezone=True), nullable=True
        ),
        sa.Column(
            "next_check_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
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
            "length(trim(name)) >= 1 AND length(name) <= 120",
            name="ck_monitors_name_length",
        ),
        sa.CheckConstraint(
            "length(url) >= 1 AND length(url) <= 2048",
            name="ck_monitors_url_length",
        ),
        sa.CheckConstraint(
            "interval_seconds >= 30 AND interval_seconds <= 86400",
            name="ck_monitors_interval_seconds",
        ),
        sa.CheckConstraint(
            "timeout_seconds >= 1 AND timeout_seconds <= 30",
            name="ck_monitors_timeout_seconds",
        ),
        sa.CheckConstraint(
            "expected_status >= 100 AND expected_status <= 599",
            name="ck_monitors_expected_status",
        ),
        sa.CheckConstraint(
            "failure_threshold >= 1 AND failure_threshold <= 10",
            name="ck_monitors_failure_threshold",
        ),
        sa.CheckConstraint(
            "consecutive_failures >= 0",
            name="ck_monitors_consecutive_failures",
        ),
        sa.CheckConstraint(
            "status IN ('pending', 'operational', 'degraded', 'down')",
            name="ck_monitors_status",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_monitors_user_id"), "monitors", ["user_id"], unique=False
    )
    op.create_index(
        "ix_monitors_active_next_check",
        "monitors",
        ["is_active", "next_check_at"],
        unique=False,
    )

    op.create_table(
        "monitor_checks",
        sa.Column("id", sa.BigInteger(), nullable=False),
        sa.Column("monitor_id", sa.UUID(), nullable=False),
        sa.Column("checked_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("region", sa.String(length=32), nullable=False),
        sa.Column("status_code", sa.Integer(), nullable=True),
        sa.Column("latency_ms", sa.Integer(), nullable=True),
        sa.Column("ok", sa.Boolean(), nullable=False),
        sa.Column("error_code", sa.String(length=32), nullable=True),
        sa.Column("error_message", sa.String(length=255), nullable=True),
        sa.CheckConstraint(
            "latency_ms IS NULL OR latency_ms >= 0", name="ck_checks_latency"
        ),
        sa.ForeignKeyConstraint(
            ["monitor_id"], ["monitors.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_monitor_checks_monitor_checked",
        "monitor_checks",
        ["monitor_id", "checked_at"],
        unique=False,
    )
    op.create_index(
        "ix_monitor_checks_checked_at",
        "monitor_checks",
        ["checked_at"],
        unique=False,
    )

    op.create_table(
        "monitor_stats_hourly",
        sa.Column("monitor_id", sa.UUID(), nullable=False),
        sa.Column(
            "bucket_start", sa.DateTime(timezone=True), nullable=False
        ),
        sa.Column(
            "total_checks", sa.Integer(), server_default="0", nullable=False
        ),
        sa.Column(
            "successful_checks",
            sa.Integer(),
            server_default="0",
            nullable=False,
        ),
        sa.Column("avg_latency_ms", sa.Integer(), nullable=True),
        sa.Column("min_latency_ms", sa.Integer(), nullable=True),
        sa.Column("max_latency_ms", sa.Integer(), nullable=True),
        sa.CheckConstraint("total_checks >= 0", name="ck_stats_total_checks"),
        sa.CheckConstraint(
            "successful_checks >= 0 AND successful_checks <= total_checks",
            name="ck_stats_successful_checks",
        ),
        sa.ForeignKeyConstraint(
            ["monitor_id"], ["monitors.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("monitor_id", "bucket_start"),
    )


def downgrade() -> None:
    op.drop_table("monitor_stats_hourly")
    op.drop_index(
        "ix_monitor_checks_checked_at", table_name="monitor_checks"
    )
    op.drop_index(
        "ix_monitor_checks_monitor_checked", table_name="monitor_checks"
    )
    op.drop_table("monitor_checks")
    op.drop_index("ix_monitors_active_next_check", table_name="monitors")
    op.drop_index(op.f("ix_monitors_user_id"), table_name="monitors")
    op.drop_table("monitors")
