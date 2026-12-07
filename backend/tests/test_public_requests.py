from httpx import AsyncClient

from tests.helpers import FakeMailer, create_request, login


async def test_created_request_appears_on_public_map(client: AsyncClient) -> None:
    created = await create_request(client)
    assert created["status"] == "new"
    assert created["lat"] == 55.76
    assert created["lon"] == 37.62

    feed = await client.get("/public/requests")
    assert feed.status_code == 200
    body = feed.json()
    assert body["total"] == 1
    assert body["items"][0]["id"] == created["id"]
    assert "contact_phone" not in body["items"][0]

    card = await client.get(f"/public/requests/{created['id']}")
    assert card.status_code == 200
    assert card.json()["responses_count"] == 0


async def test_public_feed_masks_coordinates(client: AsyncClient) -> None:
    await create_request(client, lat=55.761234, lon=37.621234)
    feed = await client.get("/public/requests")
    item = feed.json()["items"][0]
    assert item["lat"] == 55.76
    assert item["lon"] == 37.62
    assert item["is_masked"] is True
    assert item["my_response_id"] is None
    assert item["my_response_price_minor"] is None


async def test_request_outside_service_area_rejected(client: AsyncClient) -> None:
    response = await client.post(
        "/public/requests",
        json={
            "service_type": "tech_help",
            "lat": 10.0,
            "lon": 10.0,
            "contact_name": "Иван",
            "contact_phone": "+7 999 111-22-33",
            "urgency": "standard",
        },
    )
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_failed"
    assert error["details"][0]["field"] == "lat"
    assert (await client.get("/public/requests")).json()["total"] == 0


async def test_request_requires_contact(client: AsyncClient) -> None:
    response = await client.post(
        "/public/requests",
        json={
            "service_type": "tech_help",
            "lat": 55.7,
            "lon": 37.6,
            "contact_name": "Иван",
            "urgency": "standard",
        },
    )
    assert response.status_code == 422
    fields = {item["field"] for item in response.json()["error"]["details"]}
    assert "contact_phone" in fields


async def test_bbox_filter_limits_feed(client: AsyncClient) -> None:
    await create_request(client, lat=55.76, lon=37.62)
    await create_request(client, lat=59.94, lon=30.31)

    moscow = await client.get("/public/requests", params={"bbox": "37.0,55.0,38.0,56.0"})
    assert moscow.json()["total"] == 1
    assert moscow.json()["items"][0]["lat"] == 55.76

    broken = await client.get("/public/requests", params={"bbox": "37.0,55.0"})
    assert broken.status_code == 422


async def test_canceled_request_disappears_from_map(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "client@example.com")
    created = await create_request(client, headers=headers)

    canceled = await client.post(f"/me/requests/{created['id']}/cancel", headers=headers)
    assert canceled.status_code == 200
    assert canceled.json()["status"] == "canceled"
    assert (await client.get("/public/requests")).json()["total"] == 0
    assert (await client.get(f"/public/requests/{created['id']}")).json()["status"] == "canceled"


async def test_foreign_request_is_hidden_in_client_cabinet(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    created = await create_request(client, contact_email="owner@example.com")
    stranger = await login(client, mailer, "stranger@example.com")
    assert (await client.get("/me/requests", headers=stranger)).json()["total"] == 0
    assert (
        await client.post(f"/me/requests/{created['id']}/cancel", headers=stranger)
    ).status_code == 404


async def test_anonymous_request_linked_by_email_after_login(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    await create_request(client, contact_email="client@example.com")
    headers = await login(client, mailer, "client@example.com")
    mine = await client.get("/me/requests", headers=headers)
    assert mine.json()["total"] == 1


async def test_client_request_card_matches_list_item(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "client@example.com")
    created = await create_request(client, headers=headers)

    listed = (await client.get("/me/requests", headers=headers)).json()["items"][0]
    card = await client.get(f"/me/requests/{created['id']}", headers=headers)
    assert card.status_code == 200
    assert card.json() == listed
    assert card.json()["is_masked"] is False
    assert card.json()["payment_status"] == "none"


async def test_foreign_request_card_is_not_found(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    created = await create_request(client, contact_email="owner@example.com")
    stranger = await login(client, mailer, "stranger@example.com")
    card = await client.get(f"/me/requests/{created['id']}", headers=stranger)
    assert card.status_code == 404


async def test_unknown_request_returns_not_found(client: AsyncClient) -> None:
    response = await client.get("/public/requests/999")
    assert response.status_code == 404
    assert response.json()["error"] == {
        "code": "not_found",
        "message": "Заявка не найдена",
        "details": None,
    }
