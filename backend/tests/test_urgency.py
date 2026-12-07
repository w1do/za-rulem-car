from httpx import AsyncClient

from app.common.settings import Settings
from tests.helpers import (
    FakeMailer,
    create_request,
    login,
    send_payment_webhook,
)


async def _rule(client: AsyncClient, headers: dict[str, str], **amounts: int) -> dict:
    response = await client.post("/admin/urgency-rules", json={"amounts": amounts}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


async def test_standard_request_is_published_without_payment(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "client@example.com")
    created = await create_request(client, headers=headers, urgency="standard")
    mine = await client.get("/me/requests", headers=headers)
    item = mine.json()["items"][0]
    assert item["urgency_amount_minor"] == 0
    assert item["urgency_payment_status"] == "not_required"
    assert item["payment_status"] == "none"
    assert item["status"] == "new"
    assert (await client.get("/public/requests")).json()["total"] == 1
    assert created["status"] == "new"


async def test_urgent_request_waits_for_surcharge_payment(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    created_rule = await _rule(client, admin_headers, urgent=50000, critical=150000)
    client_headers = await login(client, mailer, "client@example.com")

    created = await create_request(client, headers=client_headers, urgency="urgent")
    assert created["status"] == "pending_payment"
    assert (await client.get("/public/requests")).json()["total"] == 0

    mine = await client.get("/me/requests", headers=client_headers)
    item = mine.json()["items"][0]
    assert item["urgency_amount_minor"] == 50000
    assert item["urgency_payment_status"] == "pending"
    assert item["payment_status"] == "pending"
    assert item["urgency_rule_version"] == created_rule["version"]


async def test_urgency_payment_webhook_publishes_request(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await _rule(client, admin_headers, urgent=50000)
    client_headers = await login(client, mailer, "client@example.com")
    created = await create_request(client, headers=client_headers, urgency="urgent")

    checkout = await client.post(
        f"/me/requests/{created['id']}/urgency/checkout", headers=client_headers
    )
    assert checkout.status_code == 201
    assert checkout.json()["payment_url"].startswith("https://pay.example/")

    repeated = await client.post(
        f"/me/requests/{created['id']}/urgency/checkout", headers=client_headers
    )
    assert repeated.json()["payment_id"] == checkout.json()["payment_id"]

    webhook = await send_payment_webhook(
        client, settings, payment_id=checkout.json()["payment_id"], event_id="evt-urgency"
    )
    assert webhook.status_code == 200
    assert (await client.get("/public/requests")).json()["total"] == 1

    mine = await client.get("/me/requests", headers=client_headers)
    item = mine.json()["items"][0]
    assert item["status"] == "new"
    assert item["urgency_payment_status"] == "paid"
    assert item["payment_status"] == "paid"
    assert item["urgency"] == "urgent"


async def test_new_rule_keeps_snapshot_of_old_requests(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    client_headers = await login(client, mailer, "client@example.com")
    first_rule = await _rule(client, admin_headers, urgent=50000)
    first = await create_request(client, headers=client_headers, urgency="urgent")

    second_rule = await _rule(client, admin_headers, urgent=70000)
    second = await create_request(client, headers=client_headers, urgency="urgent")

    mine = await client.get("/me/requests", headers=client_headers)
    by_id = {item["id"]: item for item in mine.json()["items"]}
    assert by_id[first["id"]]["urgency_amount_minor"] == 50000
    assert by_id[first["id"]]["urgency_rule_version"] == first_rule["version"]
    assert by_id[second["id"]]["urgency_amount_minor"] == 70000
    assert by_id[second["id"]]["urgency_rule_version"] == second_rule["version"]

    rules = await client.get("/admin/urgency-rules", headers=admin_headers)
    items = rules.json()["items"]
    assert [item["version"] for item in items] == [2, 1]
    assert items[0]["is_active"] is True
    assert items[1]["is_active"] is False
    assert items[1]["valid_to"] is not None


async def test_urgency_checkout_without_surcharge_conflicts(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    client_headers = await login(client, mailer, "client@example.com")
    created = await create_request(client, headers=client_headers, urgency="standard")
    response = await client.post(
        f"/me/requests/{created['id']}/urgency/checkout", headers=client_headers
    )
    assert response.status_code == 409


async def test_urgency_rule_patch_route_is_removed(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    created_rule = await _rule(client, admin_headers, urgent=50000)
    response = await client.patch(
        "/admin/urgency-rules", json={"id": created_rule["id"]}, headers=admin_headers
    )
    assert response.status_code == 405
    assert (await client.get("/admin/urgency-rules", headers=admin_headers)).json()["items"][0][
        "is_active"
    ] is True
