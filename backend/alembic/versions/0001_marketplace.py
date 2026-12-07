"""marketplace initial schema

Revision ID: 0001_marketplace
Revises:
Create Date: 2026-12-06
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateIndex, CreateTable, DropTable

from app.common.base import Base
from app.modules.billing import models as billing_models
from app.modules.executors import models as executor_models
from app.modules.identity import models as identity_models
from app.modules.partners import models as partner_models
from app.modules.requests import models as request_models

revision: str = "0001_marketplace"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

DIALECT = postgresql.dialect()

SEED_PLANS: tuple[tuple[str, str, int, str], ...] = (
    (
        "start",
        "Старт",
        199000,
        '["Лента заявок", "Отклики", "История заявок"]',
    ),
    (
        "pro",
        "Профи",
        399000,
        '["Лента заявок", "Отклики", "Приоритет в ленте", "Споры без очереди"]',
    ),
)

GEO_TABLES: tuple[tuple[str, str, str], ...] = (
    ("service_requests", "lat", "lon"),
    ("executor_profiles", "base_lat", "base_lon"),
    ("partners", "lat", "lon"),
)


def _emit(statement: CreateTable | CreateIndex | DropTable) -> None:
    op.execute(str(statement.compile(dialect=DIALECT)))


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")

    for table in Base.metadata.sorted_tables:
        _emit(CreateTable(table))
        for index in sorted(table.indexes, key=lambda item: item.name or ""):
            _emit(CreateIndex(index))

    for table_name, lat_column, lon_column in GEO_TABLES:
        function_name = f"zr_sync_location_{table_name}"
        op.execute(
            f"""
            CREATE OR REPLACE FUNCTION {function_name}() RETURNS trigger AS $$
            BEGIN
                NEW.location := ST_SetSRID(ST_MakePoint(
                    NEW."{lon_column}", NEW."{lat_column}"
                ), 4326)::geography;
                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql
            """
        )
        op.execute(
            f"ALTER TABLE {table_name} ADD COLUMN location geography(Point,4326)"
        )
        op.execute(
            f"""
            CREATE TRIGGER trg_{table_name}_location
            BEFORE INSERT OR UPDATE OF "{lat_column}", "{lon_column}"
            ON {table_name}
            FOR EACH ROW EXECUTE FUNCTION {function_name}()
            """
        )
        op.execute(
            f"CREATE INDEX ix_{table_name}_location ON {table_name} USING gist (location)"
        )

    for code, name, price_minor, features in SEED_PLANS:
        op.execute(
            sa.text(
                "INSERT INTO plans (code, name, price_minor, currency, interval, features, "
                "is_active) VALUES (:code, :name, :price_minor, 'RUB', 'month', "
                "CAST(:features AS jsonb), true)"
            ).bindparams(code=code, name=name, price_minor=price_minor, features=features)
        )

    op.execute(
        sa.text(
            "INSERT INTO urgency_rules (version, amounts, valid_from, is_active) "
            "VALUES (1, '{\"urgent\": 50000, \"critical\": 150000, \"standard\": 0}'::jsonb, "
            "now(), true)"
        )
    )


def downgrade() -> None:
    for table in reversed(Base.metadata.sorted_tables):
        _emit(DropTable(table))
    for table_name, _, _ in GEO_TABLES:
        op.execute(f"DROP FUNCTION IF EXISTS zr_sync_location_{table_name}() CASCADE")
