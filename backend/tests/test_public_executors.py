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

PUBLIC_ITEM_FIELDS = {
    "id",
    "display_name",
    "city",
    "service_types",
    "rating",
    "reviews_count",
    "deals_count",
    "is_available",
    "distance_km",
}


async def test_public_catalog_lists_only_verified_executors(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await make_executor(client, mailer, admin_headers, email="verified@example.com")
    unverified = await login(client, mailer, "unverified@example.com")
    created = await client.post(
        "/executor/profile",
        json={
            "company_name": "Без проверки",
            "service_types": ["tech_help"],
            "base_lat": 55.75,
            "base_lon": 37.61,
            "radius_km": 20,
        },
        headers=unverified,
    )
    assert created.status_code == 201, created.text

    response = await client.get("/public/executors")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert [item["display_name"] for item in body["items"]] == ["Топливо 24"]
    assert set(body["items"][0]) == PUBLIC_ITEM_FIELDS
    assert body["items"][0]["is_available"] is True


async def test_public_catalog_hides_executor_without_availability(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    _, profile = await make_executor(client, mailer, admin_headers)

    hidden = await client.patch(
        f"/admin/executors/{profile['user_id']}/profile",
        json={"is_available": False},
        headers=admin_headers,
    )
    assert hidden.status_code == 200, hidden.text
    assert hidden.json()["is_available"] is False

    catalog = await client.get("/public/executors")
    assert catalog.status_code == 200
    assert catalog.json()["items"] == []

    card = await client.get(f"/public/executors/{profile['user_id']}")
    assert card.status_code == 200
    assert card.json()["is_available"] is False


async def test_public_catalog_filters_by_service_type(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await make_executor(
        client, mailer, admin_headers, email="fuel@example.com", service_types=["fuel_delivery"]
    )
    await make_executor(
        client, mailer, admin_headers, email="tech@example.com", service_types=["tech_help"]
    )

    fuel = await client.get("/public/executors", params={"service_type": "fuel_delivery"})
    assert fuel.status_code == 200, fuel.text
    assert [item["display_name"] for item in fuel.json()["items"]] == ["Топливо 24"]

    tech = await client.get("/public/executors", params={"service_type": "tech_help"})
    assert tech.status_code == 200
    assert tech.json()["total"] == 1
    assert tech.json()["items"][0]["service_types"] == ["tech_help"]

    unknown = await client.get("/public/executors", params={"service_type": "tow"})
    assert unknown.status_code == 422
    assert unknown.json()["error"]["code"] == "validation_failed"


async def test_public_catalog_filters_by_city(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await make_executor(
        client,
        mailer,
        admin_headers,
        email="msk@example.com",
        company_name="Москва-топливо",
        city="Москва",
    )
    await make_executor(
        client,
        mailer,
        admin_headers,
        email="kzn@example.com",
        company_name="Казань-техпомощь",
        city="Казань",
    )

    response = await client.get("/public/executors", params={"city": "Москва"})
    assert response.status_code == 200, response.text
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["city"] == "Москва"

    empty = await client.get("/public/executors", params={"city": "Самара"})
    assert empty.status_code == 200
    assert empty.json() == {"items": [], "total": 0, "page": 1, "per_page": 20}


async def test_public_catalog_empty_result_is_not_404(client: AsyncClient) -> None:
    response = await client.get("/public/executors")
    assert response.status_code == 200
    assert response.json()["items"] == []
    assert response.json()["total"] == 0


async def test_public_catalog_paginates_and_sorts_by_rating(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    low, low_profile = await make_executor(
        client, mailer, admin_headers, email="low@example.com", company_name="А-service"
    )
    _, high_profile = await make_executor(
        client, mailer, admin_headers, email="high@example.com", company_name="Б-service"
    )
    assert low is not None
    rated = await client.patch(
        f"/admin/executors/{high_profile['user_id']}/profile",
        json={"rating": 4.8, "reviews_count": 12},
        headers=admin_headers,
    )
    assert rated.status_code == 200, rated.text

    response = await client.get("/public/executors", params={"per_page": 1})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 2
    assert body["per_page"] == 1
    assert len(body["items"]) == 1
    assert body["items"][0]["display_name"] == "Б-service"
    assert body["items"][0]["rating"] == 4.8
    assert body["items"][0]["reviews_count"] == 12
    assert body["items"][0]["id"] == high_profile["user_id"]
    assert body["items"][0]["id"] != low_profile["user_id"]


async def test_public_catalog_radius_requires_both_coordinates(client: AsyncClient) -> None:
    response = await client.get("/public/executors", params={"lat": 55.75})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_failed"


async def test_public_executor_card_has_no_contacts(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    _, profile = await make_executor(client, mailer, admin_headers)

    response = await client.get(f"/public/executors/{profile['user_id']}")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["display_name"] == "Топливо 24"
    assert body["description"] == "Доставка дизеля и бензина"
    assert body["service_types"] == ["fuel_delivery", "tech_help"]
    assert "phone" not in body
    assert "email" not in body
    assert "base_lat" not in body
    assert "base_lon" not in body
    assert "+7 999 000-00-00" not in response.text
    assert "executor@example.com" not in response.text


async def test_public_executor_card_unknown_is_404(client: AsyncClient) -> None:
    response = await client.get("/public/executors/999")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


async def test_public_executor_card_unverified_is_404(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "unverified@example.com")
    created = await client.post(
        "/executor/profile",
        json={
            "company_name": "Без проверки",
            "service_types": ["fuel_delivery"],
            "base_lat": 55.75,
            "base_lon": 37.61,
            "radius_km": 20,
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text

    response = await client.get(f"/public/executors/{created.json()['user_id']}")
    assert response.status_code == 404


async def test_cors_preflight_allows_site_origin(client: AsyncClient) -> None:
    response = await client.options(
        "/public/executors",
        headers={
            "Origin": "http://localhost:4321",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200, response.text
    assert response.headers["access-control-allow-origin"] == "http://localhost:4321"


async def test_cors_preflight_allows_production_origin(client: AsyncClient) -> None:
    response = await client.options(
        "/public/executors",
        headers={
            "Origin": "https://za-rulem.org",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200, response.text
    assert response.headers["access-control-allow-origin"] == "https://za-rulem.org"


async def test_me_responses_lists_executor_history(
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
    assert created.status_code == 201, created.text

    history = await client.get("/me/responses", headers=headers)
    assert history.status_code == 200, history.text
    body = history.json()
    assert body["total"] == 1
    assert body["items"][0]["request_id"] == request["id"]
    assert body["items"][0]["status"] == "pending"
    assert body["items"][0]["request_status"] == "has_responses"
    assert body["items"][0]["request_service_type"] == "fuel_delivery"
    assert "contact_phone" not in body["items"][0]


async def test_me_responses_empty_history_is_200(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "nobody@example.com")
    response = await client.get("/me/responses", headers=headers)
    assert response.status_code == 200
    assert response.json() == {"items": [], "total": 0}


async def test_me_responses_requires_auth(client: AsyncClient) -> None:
    response = await client.get("/me/responses")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"
