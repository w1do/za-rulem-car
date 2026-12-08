import hashlib
import hmac
import json
from typing import Any

from httpx import AsyncClient

from app.common.mail import Mailer
from app.common.settings import Settings
from app.modules.billing.service.w1do import CheckoutResult, W1doGateway


class FakeMailer(Mailer):
    def __init__(self, settings: Settings) -> None:
        super().__init__(settings)
        self.magic_links: list[dict[str, Any]] = []
        self.notifications: list[dict[str, str]] = []

    async def send_magic_link(self, email: str, token: str, ttl_minutes: int) -> None:
        self.magic_links.append({"email": email, "token": token, "ttl_minutes": ttl_minutes})

    async def send_notification(self, email: str, subject: str, body: str) -> None:
        self.notifications.append({"email": email, "subject": subject, "body": body})

    def last_token(self, email: str) -> str:
        for item in reversed(self.magic_links):
            if item["email"] == email:
                return str(item["token"])
        raise AssertionError(f"нет письма для {email}")

    def subjects_for(self, email: str) -> list[str]:
        return [item["subject"] for item in self.notifications if item["email"] == email]


class FakeGateway(W1doGateway):
    def __init__(self, settings: Settings) -> None:
        super().__init__(settings)
        self.subscription_checkouts: list[dict[str, Any]] = []
        self.payments: list[dict[str, Any]] = []
        self._sequence = 0

    async def create_subscription_checkout(
        self, *, plan_code: str, return_url: str, idempotency_key: str
    ) -> CheckoutResult:
        self.subscription_checkouts.append(
            {"plan_code": plan_code, "return_url": return_url, "key": idempotency_key}
        )
        return self._next_result("sub")

    async def create_payment(
        self,
        *,
        amount_minor: int,
        description: str,
        return_url: str,
        idempotency_key: str,
        metadata: dict[str, Any],
    ) -> CheckoutResult:
        self.payments.append(
            {
                "amount_minor": amount_minor,
                "description": description,
                "return_url": return_url,
                "key": idempotency_key,
                "metadata": metadata,
            }
        )
        return self._next_result("pay")

    def _next_result(self, prefix: str) -> CheckoutResult:
        self._sequence += 1
        return CheckoutResult(
            provider_payment_id=f"prov-{prefix}-{self._sequence}",
            redirect_url=f"https://pay.example/{prefix}/{self._sequence}",
            status="pending",
        )


async def login(client: AsyncClient, mailer: FakeMailer, email: str) -> dict[str, str]:
    requested = await client.post("/auth/magic-link", json={"email": email})
    assert requested.status_code == 202, requested.text
    token = mailer.last_token(email)
    consumed = await client.post("/auth/consume", json={"token": token})
    assert consumed.status_code == 200, consumed.text
    return {"Authorization": f"Bearer {consumed.json()['access_token']}"}


async def create_plan(
    client: AsyncClient,
    admin_headers: dict[str, str],
    *,
    code: str = "start",
    name: str = "Старт",
    price_minor: int = 199000,
    interval: str = "month",
) -> dict[str, Any]:
    response = await client.post(
        "/admin/plans",
        json={
            "code": code,
            "name": name,
            "price_minor": price_minor,
            "interval": interval,
            "features": ["Лента заявок"],
        },
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


async def make_executor(
    client: AsyncClient,
    mailer: FakeMailer,
    admin_headers: dict[str, str],
    *,
    email: str = "executor@example.com",
    company_name: str = "Топливо 24",
    city: str | None = None,
    service_types: list[str] | None = None,
    lat: float = 55.75,
    lon: float = 37.61,
    radius_km: int = 50,
) -> tuple[dict[str, str], dict[str, Any]]:
    headers = await login(client, mailer, email)
    created = await client.post(
        "/executor/profile",
        json={
            "company_name": company_name,
            "city": city,
            "description": "Доставка дизеля и бензина",
            "service_types": service_types or ["fuel_delivery", "tech_help"],
            "base_lat": lat,
            "base_lon": lon,
            "radius_km": radius_km,
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text
    submitted = await client.post(
        "/executor/verification",
        json={
            "phone": "+7 999 000-00-00",
            "documents": [{"kind": "passport", "url": "https://files.example/passport.pdf"}],
        },
        headers=headers,
    )
    assert submitted.status_code == 202, submitted.text
    verified = await client.post(
        f"/admin/executors/{created.json()['user_id']}/verify",
        json={"approved": True},
        headers=admin_headers,
    )
    assert verified.status_code == 200, verified.text
    return headers, created.json()


async def activate_subscription(
    client: AsyncClient,
    settings: Settings,
    headers: dict[str, str],
    *,
    plan_code: str = "start",
) -> dict[str, Any]:
    checkout = await client.post(
        "/billing/subscriptions/checkout",
        json={"plan_code": plan_code},
        headers={**headers, "Idempotency-Key": f"sub-{plan_code}"},
    )
    assert checkout.status_code == 201, checkout.text
    payment = checkout.json()
    webhook = await send_payment_webhook(
        client, settings, payment_id=int(payment["payment_id"]), event_id=f"evt-{plan_code}"
    )
    assert webhook.status_code == 200, webhook.text
    return payment


async def send_payment_webhook(
    client: AsyncClient,
    settings: Settings,
    *,
    payment_id: int | str,
    status: str = "succeeded",
    event_id: str = "evt-1",
    provider_payment_id: str = "prov-1",
) -> Any:
    body = {
        "event": f"payment.{status}",
        "event_id": event_id,
        "payment": {
            "id": provider_payment_id,
            "status": status,
            "amount_minor": 199000,
            "currency": "RUB",
        },
        "metadata": {"payment_id": payment_id},
    }
    raw = json.dumps(body).encode("utf-8")
    signature = hmac.new(
        settings.w1do_webhook_secret.encode("utf-8"), raw, hashlib.sha256
    ).hexdigest()
    return await client.post(
        "/billing/webhooks/w1do",
        content=raw,
        headers={"Content-Type": "application/json", "X-Signature": signature},
    )


async def create_request(
    client: AsyncClient,
    headers: dict[str, str] | None = None,
    *,
    urgency: str = "standard",
    lat: float = 55.76,
    lon: float = 37.62,
    service_type: str = "fuel_delivery",
    contact_email: str = "client@example.com",
) -> dict[str, Any]:
    response = await client.post(
        "/public/requests",
        json={
            "service_type": service_type,
            "lat": lat,
            "lon": lon,
            "contact_name": "Иван",
            "contact_phone": "+7 999 111-22-33",
            "contact_email": contact_email,
            "comment": "Закончился бензин на МКАД",
            "urgency": urgency,
        },
        headers=headers or {},
    )
    assert response.status_code == 201, response.text
    return response.json()
