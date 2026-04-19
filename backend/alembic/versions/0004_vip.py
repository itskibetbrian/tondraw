"""vip columns

Revision ID: 0004_vip
Revises: 0003_referrals
Create Date: 2026-04-19 23:42:00
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


revision: str = "0004_vip"
down_revision: str | None = "0003_referrals"
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("total_spins", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("users", sa.Column("vip_tier", sa.String(length=20), nullable=False, server_default="bronze"))


def downgrade() -> None:
    op.drop_column("users", "vip_tier")
    op.drop_column("users", "total_spins")
