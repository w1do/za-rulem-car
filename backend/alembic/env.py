from logging.config import fileConfig

from alembic import context
from asyncpg import Connection
from sqlalchemy import pool
from sqlalchemy.ext.asyncio import async_engine_from_config

from app.common.base import Base
from app.common.settings import get_settings
from app.modules.billing import models as billing_models
from app.modules.executors import models as executor_models
from app.modules.identity import models as identity_models
from app.modules.partners import models as partner_models
from app.modules.requests import models as request_models

MODEL_MODULES = (
    identity_models,
    request_models,
    executor_models,
    billing_models,
    partner_models,
)

configuration = context.config
if configuration.config_file_name is not None:
    fileConfig(configuration.config_file_name)

configuration.set_main_option("sqlalchemy.url", get_settings().database_url)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    context.configure(
        url=configuration.get_main_option("sqlalchemy.url"),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    connectable = async_engine_from_config(
        configuration.get_section(configuration.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()


def run_migrations_online() -> None:
    import asyncio

    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
