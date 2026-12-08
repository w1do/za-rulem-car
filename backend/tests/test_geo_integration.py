import asyncio
import os
from collections.abc import AsyncIterator
from pathlib import Path

import pytest
from alembic.config import Config
from httpx import ASGITransport, AsyncClient

from alembic import command
from app.common.settings import Settings, get_settings
from app.main import create_app
from tests.helpers import FakeGateway, FakeMailer, create_request, login, make_executor

BACKEND_DIR = Path(__file__).resolve().parents[1]
INTEGRATION_URL = os.environ.get("ZARULEM_INTEGRATION_DATABASE_URL")

pytestmark = pytest.mark.integration


def _alembic_config(url: str) -> Config:
    os.environ["DATABASE_URL"] = url
    get_settings.cache_clear()
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    return config


def _migrate(url: str, direction: str) -> None:
    config = _alembic_config(url)
    if direction == "up":
        command.upgrade(config, "head")
    else:
        command.downgrade(config, "base")


@pytest.fixture
async def postgis_app() -> AsyncIterator[tuple[AsyncClient, FakeMailer]]:
    if not INTEGRATION_URL:
        pytest.skip("ZARULEM_INTEGRATION_DATABASE_URL не задан")
    await asyncio.to_thread(_migrate, INTEGRATION_URL, "down")
    await asyncio.to_thread(_migrate, INTEGRATION_URL, "up")

    settings = Settings(
        database_url=INTEGRATION_URL,
        admin_emails="admin@example.com",
        w1do_api_key="test-key",
        w1do_webhook_secret="test-webhook-secret",
        ip_hash_salt="test-salt",
    )
    application = create_app(settings)
    mailer = FakeMailer(settings)
    async with application.router.lifespan_context(application):
        application.state.mailer = mailer
        application.state.payments_gateway = FakeGateway(settings)
        transport = ASGITransport(app=application)
        async with AsyncClient(transport=transport, base_url="http://test/api/v1") as client:
            yield client, mailer
    await asyncio.to_thread(_migrate, INTEGRATION_URL, "down")


async def test_nearby_partners_sorted_by_distance(
    postgis_app: tuple[AsyncClient, FakeMailer],
) -> None:
    client, mailer = postgis_app
    headers = await login(client, mailer, "admin@example.com")
    for slug, lat, lon in (
        ("far-partner", 56.20, 37.90),
        ("near-partner", 55.77, 37.63),
    ):
        created = await client.post(
            "/admin/partners",
            json={
                "slug": slug,
                "name": slug,
                "category": "auto_service",
                "address": "Москва",
                "lat": lat,
                "lon": lon,
                "moderation_status": "approved",
            },
            headers=headers,
        )
        assert created.status_code == 201, created.text

    response = await client.get(
        "/public/partners/nearby", params={"lat": 55.76, "lon": 37.62, "radius_km": 100}
    )
    assert response.status_code == 200, response.text
    items = response.json()["items"]
    assert [item["name"] for item in items] == ["near-partner", "far-partner"]
    assert items[0]["distance_km"] < items[1]["distance_km"]
    assert items[0]["is_ad"] is True


async def test_new_request_notifies_nearby_verified_executors(
    postgis_app: tuple[AsyncClient, FakeMailer],
) -> None:
    client, mailer = postgis_app
    admin_headers = await login(client, mailer, "admin@example.com")
    executor_headers = await login(client, mailer, "executor@example.com")
    created = await client.post(
        "/executor/profile",
        json={
            "company_name": "Техпомощь рядом",
            "service_types": ["tech_help"],
            "base_lat": 55.75,
            "base_lon": 37.61,
            "radius_km": 30,
        },
        headers=executor_headers,
    )
    assert created.status_code == 201, created.text
    await client.post(
        "/executor/verification",
        json={"phone": "+7 999 000-00-00", "documents": [{"kind": "passport", "url": "u"}]},
        headers=executor_headers,
    )
    verified = await client.post(
        f"/admin/executors/{created.json()['user_id']}/verify",
        json={"approved": True},
        headers=admin_headers,
    )
    assert verified.status_code == 200, verified.text

    await create_request(client, service_type="tech_help")
    assert "executor@example.com" in [item["email"] for item in mailer.notifications]


async def test_public_catalog_filters_and_sorts_by_distance(
    postgis_app: tuple[AsyncClient, FakeMailer],
) -> None:
    client, mailer = postgis_app
    admin_headers = await login(client, mailer, "admin@example.com")
    await make_executor(
        client,
        mailer,
        admin_headers,
        email="near@example.com",
        company_name="Рядом",
        lat=55.75,
        lon=37.61,
    )
    await make_executor(
        client,
        mailer,
        admin_headers,
        email="far@example.com",
        company_name="Далеко",
        lat=56.20,
        lon=37.90,
    )

    narrow = await client.get(
        "/public/executors", params={"lat": 55.76, "lon": 37.62, "radius_km": 20}
    )
    assert narrow.status_code == 200, narrow.text
    assert [item["display_name"] for item in narrow.json()["items"]] == ["Рядом"]

    wide = await client.get(
        "/public/executors", params={"lat": 55.76, "lon": 37.62, "radius_km": 200}
    )
    assert wide.status_code == 200, wide.text
    items = wide.json()["items"]
    assert [item["display_name"] for item in items] == ["Рядом", "Далеко"]
    assert items[0]["distance_km"] < items[1]["distance_km"]
