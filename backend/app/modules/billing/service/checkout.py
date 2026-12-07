from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ConflictError, ValidationFailedError
from app.modules.billing.enums import PaymentPurpose, PaymentStatus
from app.modules.billing.models import Payment
from app.modules.billing.repository import payments as payments_repo
from app.modules.billing.service import plans as plans_service
from app.modules.billing.service import subscriptions as subscriptions_service
from app.modules.billing.service.w1do import W1doGateway
from app.modules.identity.models import User


def utcnow() -> datetime:
    return datetime.now(UTC)


def validate_idempotency_key(value: str | None) -> str:
    if value is None or not value.strip():
        raise ValidationFailedError(
            details=[{"field": "Idempotency-Key", "message": "Заголовок обязателен"}]
        )
    normalized = value.strip()
    if len(normalized) > 128:
        raise ValidationFailedError(
            details=[{"field": "Idempotency-Key", "message": "Не длиннее 128 символов"}]
        )
    return normalized


async def start_subscription_checkout(
    session: AsyncSession,
    user: User,
    plan_code: str,
    idempotency_key: str,
    gateway: W1doGateway,
    return_url: str,
) -> Payment:
    existing = await payments_repo.get_by_user_and_idempotency(session, user.id, idempotency_key)
    if existing is not None:
        return existing

    plan = await plans_service.get_active(session, plan_code)
    active = await subscriptions_service.active_subscription(session, user.id)
    if active is not None and active.plan_id == plan.id:
        raise ConflictError("Подписка на этот тариф уже активна")

    payment = Payment(
        user_id=user.id,
        purpose=PaymentPurpose.subscription,
        status=PaymentStatus.created,
        amount_minor=plan.price_minor,
        currency=plan.currency,
        plan_id=plan.id,
        idempotency_key=idempotency_key,
        description=f"Подписка «{plan.name}»",
    )
    await payments_repo.add(session, payment)

    result = await gateway.create_subscription_checkout(
        plan_code=plan.code,
        return_url=return_url,
        idempotency_key=idempotency_key,
    )
    payment.provider_payment_id = result.provider_payment_id
    payment.redirect_url = result.redirect_url
    payment.status = PaymentStatus.pending
    await session.flush()
    return payment


async def start_urgency_checkout(
    session: AsyncSession,
    user_id: int,
    request_id: int,
    amount_minor: int,
    gateway: W1doGateway,
    return_url: str,
) -> Payment:
    pending = await payments_repo.get_pending_for_request(
        session, request_id, PaymentPurpose.urgency
    )
    if pending is not None:
        return pending
    if amount_minor <= 0:
        raise ConflictError("Для этой заявки надбавка за срочность не требуется")

    idempotency_key = f"urgency-{request_id}"
    payment = Payment(
        user_id=user_id,
        purpose=PaymentPurpose.urgency,
        status=PaymentStatus.created,
        amount_minor=amount_minor,
        request_id=request_id,
        idempotency_key=idempotency_key,
        description=f"Надбавка за срочность по заявке №{request_id}",
    )
    await payments_repo.add(session, payment)

    result = await gateway.create_payment(
        amount_minor=amount_minor,
        description=payment.description or "",
        return_url=return_url,
        idempotency_key=idempotency_key,
        metadata={"payment_id": payment.id, "request_id": request_id, "user_id": user_id},
    )
    payment.provider_payment_id = result.provider_payment_id
    payment.redirect_url = result.redirect_url
    payment.status = PaymentStatus.pending
    await session.flush()
    return payment


async def payment_for_webhook(
    session: AsyncSession, payment_id: int | None, provider_payment_id: str | None
) -> Payment | None:
    return await payments_repo.find_for_webhook(session, payment_id, provider_payment_id)


async def get_payment(session: AsyncSession, payment_id: int) -> Payment | None:
    return await payments_repo.get_by_id(session, payment_id)
