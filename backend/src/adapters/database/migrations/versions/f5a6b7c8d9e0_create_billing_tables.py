"""create Telegram Stars billing tables

Revision ID: f5a6b7c8d9e0
Revises: e4f5a6b7c8d9
Create Date: 2026-12-17 18:00:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "f5a6b7c8d9e0"
down_revision: str | Sequence[str] | None = "e4f5a6b7c8d9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "billing_payments",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("plan", sa.String(length=16), nullable=False),
        sa.Column("amount_stars", sa.Integer(), nullable=False),
        sa.Column(
            "currency",
            sa.String(length=3),
            server_default=sa.text("'XTR'"),
            nullable=False,
        ),
        sa.Column(
            "status",
            sa.String(length=16),
            server_default=sa.text("'pending'"),
            nullable=False,
        ),
        sa.Column("invoice_payload", sa.String(length=128), nullable=False),
        sa.Column(
            "telegram_payment_charge_id", sa.String(length=255), nullable=True
        ),
        sa.Column(
            "provider_payment_charge_id", sa.String(length=255), nullable=True
        ),
        sa.Column(
            "is_recurring",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "is_first_recurring",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "subscription_expiration_date",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
        sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("refunded_at", sa.DateTime(timezone=True), nullable=True),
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
            "amount_stars > 0", name="ck_billing_payments_amount_positive"
        ),
        sa.CheckConstraint(
            "currency = 'XTR'", name="ck_billing_payments_currency_xtr"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("invoice_payload"),
        sa.UniqueConstraint("telegram_payment_charge_id"),
    )
    op.create_index(
        op.f("ix_billing_payments_user_id"),
        "billing_payments",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_billing_payments_invoice_payload"),
        "billing_payments",
        ["invoice_payload"],
        unique=True,
    )
    op.create_index(
        "ix_billing_payments_user_status",
        "billing_payments",
        ["user_id", "status"],
        unique=False,
    )

    op.create_table(
        "user_subscriptions",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("plan", sa.String(length=16), nullable=False),
        sa.Column(
            "status",
            sa.String(length=16),
            server_default=sa.text("'active'"),
            nullable=False,
        ),
        sa.Column(
            "auto_renew",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "telegram_payment_charge_id", sa.String(length=255), nullable=True
        ),
        sa.Column(
            "current_period_start",
            sa.DateTime(timezone=True),
            nullable=False,
        ),
        sa.Column(
            "current_period_end", sa.DateTime(timezone=True), nullable=False
        ),
        sa.Column("canceled_at", sa.DateTime(timezone=True), nullable=True),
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
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
    )
    op.create_index(
        op.f("ix_user_subscriptions_user_id"),
        "user_subscriptions",
        ["user_id"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_user_subscriptions_user_id"), table_name="user_subscriptions"
    )
    op.drop_table("user_subscriptions")
    op.drop_index(
        "ix_billing_payments_user_status", table_name="billing_payments"
    )
    op.drop_index(
        op.f("ix_billing_payments_invoice_payload"),
        table_name="billing_payments",
    )
    op.drop_index(
        op.f("ix_billing_payments_user_id"), table_name="billing_payments"
    )
    op.drop_table("billing_payments")
