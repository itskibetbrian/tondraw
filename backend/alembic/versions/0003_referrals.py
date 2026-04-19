"""referrals

Revision ID: 0003_referrals
Revises: 0002_streak
Create Date: 2026-04-19 23:41:00
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


revision: str = "0003_referrals"
down_revision: str | None = "0002_streak"
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("referred_by", sa.BigInteger(), nullable=True))
    op.add_column("users", sa.Column("referral_count", sa.Integer(), nullable=False, server_default="0"))
    op.create_foreign_key("fk_users_referred_by", "users", "users", ["referred_by"], ["id"])
    op.create_table(
        "referral_rewards",
        sa.Column("id", sa.BigInteger(), sa.Identity(), primary_key=True),
        sa.Column("referrer_id", sa.BigInteger(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("referred_id", sa.BigInteger(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("coins_awarded", sa.Integer(), nullable=False, server_default="50"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )


def downgrade() -> None:
    op.drop_table("referral_rewards")
    op.drop_constraint("fk_users_referred_by", "users", type_="foreignkey")
    op.drop_column("users", "referral_count")
    op.drop_column("users", "referred_by")
