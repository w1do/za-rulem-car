import asyncio
from dataclasses import dataclass
from typing import Any

import httpx

from app.common.errors import UpstreamError
from app.common.money import CURRENCY
from app.common.settings import Settings

RETRY_AFTER_LIMIT_SECONDS = 30
BACKOFF_BASE_SECONDS = 0.2


@dataclass(frozen=True)
class CheckoutResult:
    provider_payment_id: str
    redirect_url: str
    status: str


class W1doGateway:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    async def create_subscription_checkout(
        self, *, plan_code: str, return_url: str, idempotency_key: str
    ) -> CheckoutResult:
        data = await self._request(
            "POST",
            "/api/v1/pay/subscriptions",
            json_body={"plan_code": plan_code, "return_url": return_url},
            idempotency_key=idempotency_key,
        )
        return _checkout_from(data)

    async def create_payment(
        self,
        *,
        amount_minor: int,
        description: str,
        return_url: str,
        idempotency_key: str,
        metadata: dict[str, Any],
    ) -> CheckoutResult:
        data = await self._request(
            "POST",
            self._settings.w1do_payments_path,
            json_body={
                "amount_minor": amount_minor,
                "currency": CURRENCY,
                "description": description,
                "return_url": return_url,
                "metadata": metadata,
            },
            idempotency_key=idempotency_key,
        )
        return _checkout_from(data)

    async def _request(
        self,
        method: str,
        path: str,
        *,
        json_body: dict[str, Any],
        idempotency_key: str,
    ) -> dict[str, Any]:
        if not self._settings.w1do_api_key:
            raise UpstreamError("Платёжный шлюз не настроен: не задан W1DO_API_KEY")

        headers = {
            "X-Api-Key": self._settings.w1do_api_key,
            "Accept": "application/json",
            "Idempotency-Key": idempotency_key,
        }
        if self._settings.w1do_visitor_token:
            headers["Authorization"] = f"Bearer {self._settings.w1do_visitor_token}"

        attempts = self._settings.w1do_max_retries + 1
        last_error: Exception | None = None
        async with httpx.AsyncClient(
            base_url=self._settings.w1do_base_url.rstrip("/"),
            timeout=self._settings.w1do_timeout_seconds,
            headers=headers,
        ) as client:
            for attempt in range(attempts):
                try:
                    response = await client.request(method, path, json=json_body)
                except httpx.HTTPError as exc:
                    last_error = exc
                    if attempt + 1 < attempts:
                        await asyncio.sleep(_backoff(attempt))
                        continue
                    break

                if response.status_code == 429 or response.status_code >= 500:
                    last_error = UpstreamError(_provider_error_message(response))
                    if attempt + 1 < attempts:
                        await asyncio.sleep(_retry_delay(response, attempt))
                        continue
                    break

                if response.status_code >= 400:
                    raise UpstreamError(_provider_error_message(response))

                return _unwrap(response)

        raise UpstreamError("Платёжный шлюз недоступен, повторите попытку позже") from last_error


def _backoff(attempt: int) -> float:
    delay: float = BACKOFF_BASE_SECONDS * (2**attempt)
    return min(delay, float(RETRY_AFTER_LIMIT_SECONDS))


def _retry_delay(response: httpx.Response, attempt: int) -> float:
    retry_after = response.headers.get("retry-after")
    if retry_after and retry_after.isdigit():
        return min(float(retry_after), RETRY_AFTER_LIMIT_SECONDS)
    return _backoff(attempt)


def _unwrap(response: httpx.Response) -> dict[str, Any]:
    try:
        body = response.json()
    except ValueError as exc:
        raise UpstreamError("Платёжный шлюз вернул некорректный ответ") from exc
    if isinstance(body, dict) and isinstance(body.get("data"), dict):
        return dict(body["data"])
    if isinstance(body, dict):
        return body
    raise UpstreamError("Платёжный шлюз вернул некорректный ответ")


def _checkout_from(data: dict[str, Any]) -> CheckoutResult:
    payment = data.get("payment")
    source = payment if isinstance(payment, dict) else data
    provider_payment_id = source.get("id")
    if not isinstance(provider_payment_id, str) or not provider_payment_id:
        raise UpstreamError("Платёжный шлюз не вернул идентификатор платежа")
    redirect_url = source.get("redirect_url") or ""
    status = str(source.get("status") or "pending")
    return CheckoutResult(
        provider_payment_id=provider_payment_id,
        redirect_url=str(redirect_url),
        status=status,
    )


def _provider_error_message(response: httpx.Response) -> str:
    try:
        body = response.json()
    except ValueError:
        return f"Платёжный шлюз ответил {response.status_code}"
    error = body.get("error") if isinstance(body, dict) else None
    if isinstance(error, dict) and error.get("message"):
        return str(error["message"])
    return f"Платёжный шлюз ответил {response.status_code}"
