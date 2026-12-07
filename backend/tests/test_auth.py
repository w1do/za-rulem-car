from httpx import AsyncClient

from app.common.settings import Settings
from tests.helpers import FakeMailer, login


async def test_magic_link_login_returns_token_and_cookie(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    requested = await client.post("/auth/magic-link", json={"email": "client@example.com"})
    assert requested.status_code == 202
    assert requested.json() == {"sent": True, "ttl_seconds": 900}

    consumed = await client.post(
        "/auth/consume", json={"token": mailer.last_token("client@example.com")}
    )
    assert consumed.status_code == 200
    token = consumed.json()
    assert token["token_type"] == "bearer"
    assert token["expires_in"] == 168 * 3600
    assert token["access_token"]
    assert client.cookies.get("zr_session")

    me = await client.get("/auth/me", headers={"Authorization": f"Bearer {token['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == "client@example.com"
    assert me.json()["roles"] == ["client"]
    assert me.json()["is_verified"] is True


async def test_magic_link_token_is_single_use(client: AsyncClient, mailer: FakeMailer) -> None:
    await client.post("/auth/magic-link", json={"email": "client@example.com"})
    token = mailer.last_token("client@example.com")

    first = await client.post("/auth/consume", json={"token": token})
    assert first.status_code == 200
    second = await client.post("/auth/consume", json={"token": token})
    assert second.status_code == 401
    assert second.json()["error"]["code"] == "unauthorized"


async def test_magic_link_rate_limited_per_email(client: AsyncClient, settings: Settings) -> None:
    for _ in range(settings.magic_link_per_email_per_hour):
        response = await client.post("/auth/magic-link", json={"email": "spam@example.com"})
        assert response.status_code == 202
    limited = await client.post("/auth/magic-link", json={"email": "spam@example.com"})
    assert limited.status_code == 429
    assert limited.json()["error"]["code"] == "rate_limited"


async def test_logout_revokes_session(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "client@example.com")
    assert (await client.get("/auth/me", headers=headers)).status_code == 200

    logout = await client.post("/auth/logout", headers=headers)
    assert logout.status_code == 204
    assert (await client.get("/auth/me", headers=headers)).status_code == 401


async def test_me_requires_session(client: AsyncClient) -> None:
    response = await client.get("/auth/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


async def test_admin_email_gets_admin_role(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "admin@example.com")
    me = await client.get("/auth/me", headers=headers)
    assert "admin" in me.json()["roles"]


async def test_public_meta_lists_dictionaries(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "admin@example.com")
    created = await client.post(
        "/admin/urgency-rules",
        json={"amounts": {"urgent": 50000, "critical": 150000}},
        headers=headers,
    )
    assert created.status_code == 201

    meta = await client.get("/public/meta")
    assert meta.status_code == 200
    body = meta.json()
    assert [item["value"] for item in body["service_types"]] == ["fuel_delivery", "tech_help"]
    levels = {item["value"]: item["amount_minor"] for item in body["urgency_levels"]}
    assert levels == {"standard": 0, "urgent": 50000, "critical": 150000}
    assert body["cities"]
    assert set(body["cities"][0]) == {"value", "label"}
