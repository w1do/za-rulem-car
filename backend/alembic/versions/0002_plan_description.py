"""plan description

Revision ID: 0002_plan_description
Revises: 0001_marketplace
Create Date: 2026-12-06
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0002_plan_description"
down_revision: str | None = "0001_marketplace"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("ALTER TABLE plans ADD COLUMN IF NOT EXISTS description TEXT")


def downgrade() -> None:
    op.execute("ALTER TABLE plans DROP COLUMN IF EXISTS description")
