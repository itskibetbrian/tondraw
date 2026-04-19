"""weekly leaderboard

Revision ID: 0005_leaderboard
Revises: 0004_vip
Create Date: 2026-04-19 23:43:00
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


revision: str = "0005_leaderboard"
down_revision: str | None = "0004_vip"
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "leaderboard_weekly",
        sa.Column("id", sa.BigInteger(), sa.Identity(), primary_key=True),
        sa.Column("user_id", sa.BigInteger(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("week_start", sa.Date(), nullable=False),
        sa.Column("coins_won", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("spin_count", sa.Integer(), nullable=False, server_default="0"),
        sa.UniqueConstraint("user_id", "week_start", name="uq_leaderboard_weekly_user_week"),
    )


def downgrade() -> None:
    op.drop_table("leaderboard_weekly")
