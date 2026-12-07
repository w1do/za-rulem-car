from datetime import UTC, datetime, time, timedelta
from zoneinfo import ZoneInfo

from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import update

from app.common.settings import Settings
from app.modules.requests.models import ServiceRequest
from tests.helpers import (
    FakeMailer,
    activate_subscription,
    create_plan,
    create_request,
    login,
    make_executor,
)


async def test_admin_routes_forbidden_for_client(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "client@example.com")
    for path in ("/admin/dashboard", "/admin/requests", "/admin/users", "/admin/plans"):
        response = await client.get(path, headers=headers)
        assert response.status_code == 403
        assert response.json()["error"]["code"] == "forbidden"
    client.cookies.clear()
    assert (await client.get("/admin/dashboard")).status_code == 401


async def test_dashboard_counts_requests_responses_and_payments(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    client_headers = await login(client, mailer, "client@example.com")
    request = await create_request(client, headers=client_headers)
    executor_headers, _ = await make_executor(client, mailer, admin_headers)
    await activate_subscription(client, settings, executor_headers)
    await client.post(
        f"/executor/requests/{request['id']}/responses",
        json={"message": "Буду через час", "price_minor": 120000},
        headers=executor_headers,
    )

    response = await client.get("/admin/dashboard", headers=admin_headers)
    assert response.status_code == 200
    body = response.json()
    assert body["requests"]["total"] == 1
    assert body["requests"]["new"] == 0
    assert body["responses"]["total"] == 1
    assert body["subscriptions"]["active"] == 1
    assert body["subscriptions"]["payments_minor"] == 199000
    assert body["partners"] == {"clicks": 0, "impressions": 0}
    assert body["period"]["to"] == datetime.now(ZoneInfo(settings.timezone)).date().isoformat()
    assert body["series"][-1]["payments_minor"] == 199000


async def test_dashboard_returns_daily_series(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    client_headers = await login(client, mailer, "client@example.com")
    await create_request(client, headers=client_headers)
    executor_headers, _ = await make_executor(client, mailer, admin_headers)
    await activate_subscription(client, settings, executor_headers)

    today = datetime.now(ZoneInfo(settings.timezone)).date()
    start = today - timedelta(days=2)
    response = await client.get(
        "/admin/dashboard",
        params={"from": start.isoformat(), "to": today.isoformat()},
        headers=admin_headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["period"] == {"from": start.isoformat(), "to": today.isoformat()}
    days = [point["date"] for point in body["series"]]
    assert days == [(start + timedelta(days=offset)).isoformat() for offset in range(3)]
    assert body["series"][0] == {
        "date": start.isoformat(),
        "requests": 0,
        "responses": 0,
        "payments_minor": 0,
    }
    assert body["series"][-1]["requests"] == 1
    assert body["series"][-1]["payments_minor"] == 199000


async def test_dashboard_default_period_includes_today(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    client_headers = await login(client, mailer, "client@example.com")
    await create_request(client, headers=client_headers)

    today = datetime.now(ZoneInfo(settings.timezone)).date()
    response = await client.get("/admin/dashboard", headers=admin_headers)
    assert response.status_code == 200
    body = response.json()
    assert body["period"] == {
        "from": (today - timedelta(days=29)).isoformat(),
        "to": today.isoformat(),
    }
    assert len(body["series"]) == 30
    assert body["series"][-1]["date"] == today.isoformat()
    assert body["requests"]["total"] == 1
    assert body["series"][-1]["requests"] == 1


async def test_dashboard_series_uses_local_timezone(
    client: AsyncClient, mailer: FakeMailer, settings: Settings, app: FastAPI
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    client_headers = await login(client, mailer, "client@example.com")
    created = await create_request(client, headers=client_headers)

    zone = ZoneInfo(settings.timezone)
    today = datetime.now(zone).date()
    local_night_utc = datetime.combine(today, time(0, 30), tzinfo=zone).astimezone(UTC)
    async with app.state.session_factory() as session:
        await session.execute(
            update(ServiceRequest)
            .where(ServiceRequest.id == created["id"])
            .values(created_at=local_night_utc.replace(tzinfo=None))
        )
        await session.commit()

    response = await client.get(
        "/admin/dashboard",
        params={"from": (today - timedelta(days=1)).isoformat(), "to": today.isoformat()},
        headers=admin_headers,
    )
    assert response.status_code == 200
    points = {point["date"]: point for point in response.json()["series"]}
    assert points[today.isoformat()]["requests"] == 1
    assert points[(today - timedelta(days=1)).isoformat()]["requests"] == 0


async def test_hot_filter_returns_urgent_requests(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    client_headers = await login(client, mailer, "client@example.com")
    await create_request(client, headers=client_headers, urgency="standard")
    await create_request(client, headers=client_headers, urgency="critical")

    hot = await client.get("/admin/requests", params={"hot": "true"}, headers=admin_headers)
    assert hot.status_code == 200
    assert hot.json()["total"] == 1
    assert hot.json()["items"][0]["urgency"] == "critical"

    paged = await client.get(
        "/admin/requests", params={"page": 1, "per_page": 1}, headers=admin_headers
    )
    assert paged.json()["per_page"] == 1
    assert paged.json()["total"] == 2
    assert len(paged.json()["items"]) == 1


async def test_moderation_reject_hides_request_and_notifies_client(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    created = await create_request(client)

    rejected = await client.post(
        f"/admin/requests/{created['id']}/moderate",
        json={"decision": "reject", "reason": "Тестовая заявка"},
        headers=admin_headers,
    )
    assert rejected.status_code == 200
    assert rejected.json()["status"] == "rejected"
    assert (await client.get("/public/requests")).json()["total"] == 0
    assert any("отклонена" in subject for subject in mailer.subjects_for("client@example.com"))

    without_reason = await client.post(
        f"/admin/requests/{created['id']}/moderate",
        json={"decision": "reject"},
        headers=admin_headers,
    )
    assert without_reason.status_code == 409


async def test_admin_can_approve_and_edit_request(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    created = await create_request(client)

    approved = await client.post(
        f"/admin/requests/{created['id']}/moderate",
        json={"decision": "approve"},
        headers=admin_headers,
    )
    assert approved.json()["moderation_status"] == "approved"

    edited = await client.patch(
        f"/admin/requests/{created['id']}",
        json={"status": "completed", "comment": "Закрыто оператором"},
        headers=admin_headers,
    )
    assert edited.status_code == 200
    assert edited.json()["status"] == "completed"
    assert edited.json()["comment"] == "Закрыто оператором"
    assert (await client.get("/public/requests")).json()["total"] == 0


async def test_admin_users_search_and_patch(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await login(client, mailer, "ivan@example.com")
    await login(client, mailer, "petr@example.com")

    found = await client.get("/admin/users", params={"q": "ivan"}, headers=admin_headers)
    assert found.status_code == 200
    assert found.json()["total"] == 1
    user_id = found.json()["items"][0]["id"]

    patched = await client.patch(
        f"/admin/users/{user_id}",
        json={"is_active": False, "roles": ["client", "executor"]},
        headers=admin_headers,
    )
    assert patched.status_code == 200
    assert patched.json()["is_active"] is False
    assert sorted(patched.json()["roles"]) == ["client", "executor"]

    by_role = await client.get("/admin/users", params={"role": "admin"}, headers=admin_headers)
    assert [item["email"] for item in by_role.json()["items"]] == ["admin@example.com"]


async def test_admin_users_expose_executor_state_and_requests_count(
    client: AsyncClient, mailer: FakeMailer, settings: Settings
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    client_headers = await login(client, mailer, "client@example.com")
    await create_request(client, headers=client_headers)
    executor_headers, _ = await make_executor(client, mailer, admin_headers)
    await activate_subscription(client, settings, executor_headers)

    executor = await client.get(
        "/admin/users", params={"q": "executor"}, headers=admin_headers
    )
    executor_item = executor.json()["items"][0]
    assert executor_item["executor_verified"] is True
    assert executor_item["subscription_status"] == "active"
    assert executor_item["requests_count"] == 0

    client_item = (
        await client.get("/admin/users", params={"q": "client"}, headers=admin_headers)
    ).json()["items"][0]
    assert client_item["executor_verified"] is None
    assert client_item["subscription_status"] is None
    assert client_item["requests_count"] == 1


async def test_manual_subscription_activation(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers, code="pro", name="Профи", price_minor=399000)
    executor_headers, profile = await make_executor(client, mailer, admin_headers)

    activated = await client.post(
        "/admin/subscriptions/manual",
        json={"user_id": profile["user_id"], "plan_code": "pro", "months": 2},
        headers=admin_headers,
    )
    assert activated.status_code == 200
    assert activated.json()["plan_code"] == "pro"
    assert activated.json()["status"] == "active"

    status = await client.get("/executor/subscription", headers=executor_headers)
    assert status.json()["plan_code"] == "pro"
    assert status.json()["status"] == "active"


async def test_dispute_flow_visible_in_admin(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    client_headers = await login(client, mailer, "client@example.com")
    created = await create_request(client, headers=client_headers)

    opened = await client.post(
        f"/me/requests/{created['id']}/disputes",
        json={"reason": "Исполнитель не приехал", "comment": "Ждали два часа"},
        headers=client_headers,
    )
    assert opened.status_code == 201
    dispute_id = opened.json()["id"]

    listed = await client.get("/admin/disputes", headers=admin_headers)
    assert listed.status_code == 200
    item = listed.json()["items"][0]
    assert item["id"] == dispute_id
    assert item["status"] == "open"
    assert item["events"][0]["action"] == "opened"

    updated = await client.patch(
        f"/admin/disputes/{dispute_id}",
        json={"status": "resolved", "resolution": "Возврат надбавки"},
        headers=admin_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "resolved"
    assert updated.json()["resolution"] == "Возврат надбавки"
    assert "resolution_comment" not in updated.json()
    assert updated.json()["events"][-1]["action"] == "status:resolved"


async def test_patch_plan_by_path_id(client: AsyncClient, mailer: FakeMailer) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    created = await create_plan(client, admin_headers)

    patched = await client.patch(
        f"/admin/plans/{created['id']}",
        json={"name": "Старт плюс", "price_minor": 249000, "description": "Доступ на месяц"},
        headers=admin_headers,
    )
    assert patched.status_code == 200
    assert patched.json()["id"] == created["id"]
    assert patched.json()["name"] == "Старт плюс"
    assert patched.json()["price_minor"] == 249000
    assert patched.json()["description"] == "Доступ на месяц"

    missing = await client.patch(
        "/admin/plans/999", json={"price_minor": 1000}, headers=admin_headers
    )
    assert missing.status_code == 404


async def test_executor_verification_rejection_blocks_feed(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    admin_headers = await login(client, mailer, "admin@example.com")
    await create_plan(client, admin_headers)
    headers = await login(client, mailer, "executor@example.com")
    created = await client.post(
        "/executor/profile",
        json={
            "company_name": "Сомнительный сервис",
            "service_types": ["tech_help"],
            "base_lat": 55.75,
            "base_lon": 37.61,
            "radius_km": 20,
        },
        headers=headers,
    )
    await client.post(
        "/executor/verification",
        json={"phone": "+7 999 000-00-00", "documents": [{"kind": "passport", "url": "u"}]},
        headers=headers,
    )
    rejected = await client.post(
        f"/admin/executors/{created.json()['user_id']}/verify",
        json={"approved": False, "reason": "Документы не читаются"},
        headers=admin_headers,
    )
    assert rejected.status_code == 200
    assert rejected.json()["verification_status"] == "rejected"
    assert rejected.json()["reason"] == "Документы не читаются"

    feed = await client.get("/executor/requests", headers=headers)
    assert feed.status_code == 403
    profile = await client.get("/executor/profile", headers=headers)
    assert profile.json()["verification_reason"] == "Документы не читаются"
