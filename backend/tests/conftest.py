from collections.abc import AsyncIterator
from pathlib import Path

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from app.common.base import Base
from app.common.settings import Settings
from app.main import create_app
from tests.helpers import FakeGateway, FakeMailer


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(
        database_url=f"sqlite+aiosqlite:///{tmp_path / 'test.db'}",
        app_env="dev",
        timezone="Europe/Moscow",
        magic_link_base_url="http://localhost:5173",
        admin_emails="admin@example.com",
        magic_link_per_email_per_hour=3,
        magic_link_per_ip_per_hour=1000,
        w1do_api_key="test-key",
        w1do_visitor_token="test-visitor",
        w1do_webhook_secret="test-webhook-secret",
        ip_hash_salt="test-salt",
        response_deadline_minutes=60,
    )


@pytest.fixture
async def app(settings: Settings) -> AsyncIterator[FastAPI]:
    application = create_app(settings)
    async with application.router.lifespan_context(application):
        application.state.mailer = FakeMailer(settings)
        application.state.payments_gateway = FakeGateway(settings)
        async with application.state.engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)
        yield application


@pytest.fixture
async def client(app: FastAPI) -> AsyncIterator[AsyncClient]:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test/api/v1") as http:
        yield http


@pytest.fixture
def mailer(app: FastAPI) -> FakeMailer:
    return app.state.mailer


@pytest.fixture
def gateway(app: FastAPI) -> FakeGateway:
    return app.state.payments_gateway
