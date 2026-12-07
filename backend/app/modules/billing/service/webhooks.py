from datetime import UTC, datetime

from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import NotFoundError, UnauthorizedError, ValidationFailedError
from app.common.security import verify_webhook_signature
from app.common.settings import Settings
from app.modules.billing.enums import PaymentPurpose, PaymentStatus
from app.modules.billing.models import Payment
from app.modules.billing.repository import payments as payments_repo
from app.modules.billing.repository import webhooks as webhooks_repo
from app.modules.billing.service import subscriptions as subscriptions_service
from app.modules.requests.service import requests as requests_service

PROVIDER = "w1do"

_STATUS_MAP: dict[str, PaymentStatus] = {
    "succeeded": PaymentStatus.succeeded,
    "paid": PaymentStatus.succeeded,
    "success": PaymentStatus.succeeded,
    "failed": PaymentStatus.failed,
    "error": PaymentStatus.failed,
    "canceled": PaymentStatus.canceled,
    "cancelled": PaymentStatus.canceled,
}


class WebhookPayment(BaseModel):
    id: str = Field(description="Идентификатор платежа на стороне шлюза")
    status: str = Field(description="Статус платежа у провайдера")
    amount_minor: int = Field(description="Сумма в копейках")
    currency: str = Field(default="RUB", description="Валюта")


class WebhookMetadata(BaseModel):
    payment_id: int | None = Field(default=None, description="Наш идентификатор платежа")
    request_id: int | None = Field(default=None, description="Заявка для надбавки срочности")
    user_id: int | None = Field(default=None, description="Исполнитель подписки")


class WebhookPayload(BaseModel):
    event: str = Field(
        description="Тип события: payment.succeeded, payment.failed, payment.canceled"
    )
    event_id: str = Field(description="Уникальный идентификатор события у провайдера")
    payment: WebhookPayment = Field(description="Платёж, к которому относится событие")
    metadata: WebhookMetadata = Field(
        default_factory=WebhookMetadata, description="Наши идентификаторы из запроса на оплату"
    )


def utcnow() -> datetime:
    return datetime.now(UTC)


async def handle(
    session: AsyncSession, settings: Settings, raw_body: bytes, signature: str | None
) -> bool:
    if not verify_webhook_signature(settings.w1do_webhook_secret, raw_body, signature):
        raise UnauthorizedError("Неверная подпись вебхука")

    try:
        payload = WebhookPayload.model_validate_json(raw_body)
    except ValidationError as exc:
        raise ValidationFailedError(
            details=[{"field": "payload", "message": error["msg"]} for error in exc.errors()]
        ) from exc

    if await webhooks_repo.get_by_event_id(session, PROVIDER, payload.event_id) is not None:
        return False

    payment = await payments_repo.find_for_webhook(
        session, payload.metadata.payment_id, payload.payment.id
    )
    if payment is None:
        raise NotFoundError("Платёж из вебхука не найден")

    event = await webhooks_repo.add(
        session, PROVIDER, payload.event_id, payload.event, payload.model_dump(mode="json")
    )

    if payment.status == PaymentStatus.succeeded:
        webhooks_repo.mark_processed(event, utcnow())
        return False

    status = _STATUS_MAP.get(payload.payment.status.lower())
    if status is None:
        raise ValidationFailedError(
            details=[{"field": "payment.status", "message": "Неизвестный статус платежа"}]
        )

    if status == PaymentStatus.succeeded:
        await _confirm_payment(session, payment)
    else:
        payment.status = status

    webhooks_repo.mark_processed(event, utcnow())
    await session.flush()
    return True


async def _confirm_payment(session: AsyncSession, payment: Payment) -> None:
    payment.status = PaymentStatus.succeeded
    payment.paid_at = utcnow()
    if payment.purpose == PaymentPurpose.subscription:
        await subscriptions_service.activate_for_payment(session, payment)
        return
    if payment.purpose == PaymentPurpose.urgency and payment.request_id is not None:
        await requests_service.confirm_urgency_payment(session, payment.request_id)
