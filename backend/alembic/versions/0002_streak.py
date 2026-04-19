"""streak columns

Revision ID: 0002_streak
Revises: 0001_initial
Create Date: 2026-04-19 23:40:00
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


revision: str = "0002_streak"
down_revision: str | None = "0001_initial"
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("last_login_date", sa.Date(), nullable=True))
    op.add_column("users", sa.Column("login_streak", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("users", sa.Column("longest_streak", sa.Integer(), nullable=False, server_default="0"))


def downgrade() -> None:
    op.drop_column("users", "longest_streak")
    op.drop_column("users", "login_streak")
    op.drop_column("users", "last_login_date")
