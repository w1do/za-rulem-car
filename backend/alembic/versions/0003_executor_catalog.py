"""executor catalog fields

Revision ID: 0003_executor_catalog
Revises: 0002_plan_description
Create Date: 2026-12-08
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0003_executor_catalog"
down_revision: str | None = "0002_plan_description"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE executor_profiles "
        "ADD COLUMN IF NOT EXISTS city VARCHAR(128) NOT NULL DEFAULT ''"
    )
    op.execute(
        "ALTER TABLE executor_profiles "
        "ADD COLUMN IF NOT EXISTS is_available BOOLEAN NOT NULL DEFAULT true"
    )
    op.execute("ALTER TABLE executor_profiles ADD COLUMN IF NOT EXISTS rating DOUBLE PRECISION")
    op.execute(
        "ALTER TABLE executor_profiles "
        "ADD COLUMN IF NOT EXISTS reviews_count INTEGER NOT NULL DEFAULT 0"
    )


def downgrade() -> None:
    op.execute("ALTER TABLE executor_profiles DROP COLUMN IF EXISTS reviews_count")
    op.execute("ALTER TABLE executor_profiles DROP COLUMN IF EXISTS rating")
    op.execute("ALTER TABLE executor_profiles DROP COLUMN IF EXISTS is_available")
    op.execute("ALTER TABLE executor_profiles DROP COLUMN IF EXISTS city")
