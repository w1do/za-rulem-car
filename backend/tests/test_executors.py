from httpx import AsyncClient

from app.common.settings import Settings
from tests.helpers import (
    FakeMailer,
    activate_subscription,
    create_plan,
    create_request,
    login,
    make_executor,
)


async def test_executor_cannot_see_requests_before_verification(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    await create_request(client)
    headers = await login(client, mailer, "executor@example.com")
    created = await client.post(
        "/executor/profile",
        json={
            "company_name": "Топливо 24",
            "service_types": ["fuel_delivery"],
            "base_lat": 55.75,
            "base_lon": 37.61,
            "radius_km": 50,
        },
        headers=headers,
    )
    assert created.status_code == 201

    feed = await client.get("/executor/requests", headers=headers)
    assert feed.status_code == 403
    assert feed.json()["error"]["code"] == "forbidden"


async def test_respond_requires_active_subscription(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    request = await create_request(client)
    headers, _ = await make_executor(client, mailer, admin_headers)

    feed = await client.get("/executor/requests", headers=headers)
    assert feed.status_code == 402
    assert feed.json()["error"]["code"] == "subscription_required"

    response = await client.post(
        f"/executor/requests/{request['id']}/responses",
        json={"message": "Привезу за 40 минут", "price_minor": 150000},
        headers=headers,
    )
    assert response.status_code == 402


async def test_respond_by_subscribed_executor_notifies_client(
    client: AsyncClient,
    mailer: FakeMailer,
    settings: Settings,
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    request = await create_request(client)
    headers, _ = await make_executor(client, mailer, admin_headers)
    await activate_subscription(client, settings, headers)

    created = await client.post(
        f"/executor/requests/{request['id']}/responses",
        json={"message": "Привезу за 40 минут", "price_minor": 150000},
        headers=headers,
    )
    assert created.status_code == 201, created.text
    assert created.json()["status"] == "pending"
    assert created.json()["executor_company_name"] == "Топливо 24"

    feed = await client.get("/executor/requests", headers=headers)
    assert feed.status_code == 200
    assert feed.json()["items"][0]["contact_phone"] == "+7 999 111-22-33"
    assert feed.json()["items"][0]["lat"] == 55.76

    public = await client.get("/public/requests")
    assert public.json()["items"][0]["responses_count"] == 1
    assert public.json()["items"][0]["status"] == "has_responses"
    assert "client@example.com" in [item["email"] for item in mailer.notifications]


async def test_repeat_response_conflicts(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    request = await create_request(client)
    headers, _ = await make_executor(client, mailer, admin_headers)
    await activate_subscription(client, settings, headers)

    payload = {"message": "Привезу", "price_minor": 100000}
    first = await client.post(
        f"/executor/requests/{request['id']}/responses", json=payload, headers=headers
    )
    assert first.status_code == 201
    second = await client.post(
        f"/executor/requests/{request['id']}/responses", json=payload, headers=headers
    )
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "conflict"


async def test_client_accepts_response_and_executor_sees_it(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    client_headers = await login(client, mailer, "client@example.com")
    request = await create_request(client, headers=client_headers)
    headers, _ = await make_executor(client, mailer, admin_headers)
    await activate_subscription(client, settings, headers)
    response = await client.post(
        f"/executor/requests/{request['id']}/responses",
        json={"message": "Буду через 30 минут", "price_minor": 120000},
        headers=headers,
    )
    response_id = response.json()["id"]

    accepted = await client.post(f"/me/responses/{response_id}/accept", headers=client_headers)
    assert accepted.status_code == 200
    assert accepted.json()["status"] == "accepted"
    mine = await client.get("/me/requests", headers=client_headers)
    assert mine.json()["items"][0]["status"] == "accepted"
    subjects = mailer.subjects_for("executor@example.com")
    assert any("принят" in subject for subject in subjects)


async def test_executor_withdraw_returns_request_to_pool(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    client_headers = await login(client, mailer, "client@example.com")
    request = await create_request(client, headers=client_headers)
    headers, _ = await make_executor(client, mailer, admin_headers)
    await activate_subscription(client, settings, headers)
    response = await client.post(
        f"/executor/requests/{request['id']}/responses",
        json={"message": "Возьму", "price_minor": 90000},
        headers=headers,
    )
    response_id = response.json()["id"]
    await client.post(f"/me/responses/{response_id}/accept", headers=client_headers)

    withdrawn = await client.delete(f"/executor/responses/{response_id}", headers=headers)
    assert withdrawn.status_code == 204
    mine = await client.get("/me/requests", headers=client_headers)
    assert mine.json()["items"][0]["status"] == "new"
    assert (await client.get("/public/requests")).json()["total"] == 1
    assert any("отказался" in subject for subject in mailer.subjects_for("client@example.com"))


async def test_executor_profile_is_unique(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    headers, profile = await make_executor(client, mailer, admin_headers)

    repeated = await client.post(
        "/executor/profile",
        json={
            "company_name": "Другая компания",
            "service_types": ["tech_help"],
            "base_lat": 55.75,
            "base_lon": 37.61,
            "radius_km": 10,
        },
        headers=headers,
    )
    assert repeated.status_code == 409
    assert profile["verification_status"] == "none"

    fetched = await client.get("/executor/profile", headers=headers)
    assert fetched.status_code == 200
    assert fetched.json()["documents_count"] == 1


async def test_executor_feed_exposes_my_response(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    request = await create_request(client)
    headers, _ = await make_executor(client, mailer, admin_headers)
    await activate_subscription(client, settings, headers)
    created = await client.post(
        f"/executor/requests/{request['id']}/responses",
        json={"message": "Привезу за 40 минут", "price_minor": 150000},
        headers=headers,
    )

    feed = await client.get("/executor/requests", headers=headers)
    item = feed.json()["items"][0]
    assert item["is_masked"] is False
    assert item["my_response_id"] == created.json()["id"]
    assert item["my_response_price_minor"] == 150000


async def test_patch_executor_profile_updates_fields(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    headers, _ = await make_executor(client, mailer, admin_headers)

    patched = await client.patch(
        "/executor/profile",
        json={
            "company_name": "Топливо 24 Плюс",
            "description": "Круглосуточная доставка",
            "phone": "+7 999 111-22-33",
            "service_types": ["tech_help"],
            "radius_km": 120,
        },
        headers=headers,
    )
    assert patched.status_code == 200
    assert patched.json()["company_name"] == "Топливо 24 Плюс"
    assert patched.json()["description"] == "Круглосуточная доставка"
    assert patched.json()["phone"] == "+7 999 111-22-33"
    assert patched.json()["service_types"] == ["tech_help"]
    assert patched.json()["radius_km"] == 120
    assert patched.json()["verification_status"] == "approved"

    repeated = await client.post(
        "/executor/profile",
        json={
            "company_name": "Другая компания",
            "service_types": ["tech_help"],
            "base_lat": 55.75,
            "base_lon": 37.61,
            "radius_km": 10,
        },
        headers=headers,
    )
    assert repeated.status_code == 409


async def test_patch_executor_profile_without_profile_is_not_found(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "executor@example.com")
    response = await client.patch(
        "/executor/profile", json={"company_name": "Новая"}, headers=headers
    )
    assert response.status_code == 404


async def test_subscription_status_is_independent_of_verification(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "executor@example.com")
    status = await client.get("/executor/subscription", headers=headers)
    assert status.status_code == 200
    assert status.json() == {"plan_code": None, "status": "none", "expires_at": None}
