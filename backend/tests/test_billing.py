from httpx import AsyncClient

from app.common.settings import Settings
from tests.helpers import (
    FakeGateway,
    FakeMailer,
    activate_subscription,
    create_plan,
    login,
    make_executor,
    send_payment_webhook,
)


async def test_checkout_requires_idempotency_key(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers = await login(client, mailer, "executor@example.com")

    response = await client.post(
        "/billing/subscriptions/checkout", json={"plan_code": "start"}, headers=headers
    )
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_failed"
    assert error["details"][0]["field"] == "Idempotency-Key"


async def test_checkout_returns_payment_url(
    client: AsyncClient, mailer: FakeMailer, gateway: FakeGateway
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers = await login(client, mailer, "executor@example.com")

    response = await client.post(
        "/billing/subscriptions/checkout",
        json={"plan_code": "start"},
        headers={**headers, "Idempotency-Key": "order-1"},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["payment_url"].startswith("https://pay.example/")
    assert isinstance(body["payment_id"], str)
    assert gateway.subscription_checkouts[0]["plan_code"] == "start"
    assert gateway.subscription_checkouts[0]["key"] == "order-1"


async def test_checkout_is_idempotent_by_key(
    client: AsyncClient, mailer: FakeMailer, gateway: FakeGateway
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers = await login(client, mailer, "executor@example.com")
    request_headers = {**headers, "Idempotency-Key": "same-key"}

    first = await client.post(
        "/billing/subscriptions/checkout", json={"plan_code": "start"}, headers=request_headers
    )
    second = await client.post(
        "/billing/subscriptions/checkout", json={"plan_code": "start"}, headers=request_headers
    )
    assert first.json()["payment_id"] == second.json()["payment_id"]
    assert len(gateway.subscription_checkouts) == 1


async def test_webhook_activates_subscription(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers, _ = await make_executor(client, mailer, admin_headers)

    payment = await activate_subscription(client, settings, headers)
    status = await client.get("/executor/subscription", headers=headers)
    assert status.status_code == 200
    assert status.json()["plan_code"] == "start"
    assert status.json()["status"] == "active"
    assert status.json()["expires_at"] is not None
    assert int(payment["payment_id"]) > 0


async def test_repeat_webhook_does_not_reactivate(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers, _ = await make_executor(client, mailer, admin_headers)
    payment = await activate_subscription(client, settings, headers)
    before = (await client.get("/executor/subscription", headers=headers)).json()

    repeated = await send_payment_webhook(
        client, settings, payment_id=payment["payment_id"], event_id="evt-start"
    )
    assert repeated.status_code == 200
    assert repeated.json()["received"] is False

    after = (await client.get("/executor/subscription", headers=headers)).json()
    assert after["expires_at"] == before["expires_at"]


async def test_new_event_for_paid_payment_does_not_extend_period(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers, _ = await make_executor(client, mailer, admin_headers)
    payment = await activate_subscription(client, settings, headers)
    before = (await client.get("/executor/subscription", headers=headers)).json()

    duplicate = await send_payment_webhook(
        client, settings, payment_id=payment["payment_id"], event_id="evt-another"
    )
    assert duplicate.status_code == 200
    after = (await client.get("/executor/subscription", headers=headers)).json()
    assert after["expires_at"] == before["expires_at"]


async def test_invalid_webhook_signature_is_rejected(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers = await login(client, mailer, "executor@example.com")
    checkout = await client.post(
        "/billing/subscriptions/checkout",
        json={"plan_code": "start"},
        headers={**headers, "Idempotency-Key": "sub-x"},
    )

    payload = {
        "event": "payment.succeeded",
        "event_id": "evt-forged",
        "payment": {"id": "prov", "status": "succeeded", "amount_minor": 199000},
        "metadata": {"payment_id": checkout.json()["payment_id"]},
    }
    response = await client.post(
        "/billing/webhooks/w1do",
        json=payload,
        headers={"X-Signature": "deadbeef"},
    )
    assert response.status_code == 401
    status = await client.get("/executor/subscription", headers=headers)
    assert status.json()["status"] == "none"


async def test_checkout_conflicts_with_active_subscription(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers = await login(client, mailer, "executor@example.com")
    await activate_subscription(client, settings, headers)

    conflict = await client.post(
        "/billing/subscriptions/checkout",
        json={"plan_code": "start"},
        headers={**headers, "Idempotency-Key": "second"},
    )
    assert conflict.status_code == 409
    assert conflict.json()["error"]["code"] == "conflict"


async def test_unknown_plan_returns_not_found(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "executor@example.com")
    response = await client.post(
        "/billing/subscriptions/checkout",
        json={"plan_code": "ghost"},
        headers={**headers, "Idempotency-Key": "ghost-1"},
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


async def test_plans_catalog_lists_active_plans(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers, code="start", price_minor=199000)
    pro = await create_plan(client, admin_headers, code="pro", name="Профи", price_minor=399000)

    catalog = await client.get("/billing/plans")
    assert catalog.status_code == 200
    items = catalog.json()["items"]
    assert [item["code"] for item in items] == ["start", "pro"]
    assert items[0]["price_minor"] == 199000
    assert items[0]["currency"] == "RUB"

    archived = await client.patch(
        f"/admin/plans/{pro['id']}", json={"is_active": False}, headers=admin_headers
    )
    assert archived.status_code == 200
    assert [item["code"] for item in (await client.get("/billing/plans")).json()["items"]] == [
        "start"
    ]


async def test_failed_payment_does_not_activate_subscription(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers = await login(client, mailer, "executor@example.com")
    checkout = await client.post(
        "/billing/subscriptions/checkout",
        json={"plan_code": "start"},
        headers={**headers, "Idempotency-Key": "failed-1"},
    )

    webhook = await send_payment_webhook(
        client,
        settings,
        payment_id=checkout.json()["payment_id"],
        status="failed",
        event_id="evt-failed",
    )
    assert webhook.status_code == 200
    status = await client.get("/executor/subscription", headers=headers)
    assert status.json()["status"] == "none"
