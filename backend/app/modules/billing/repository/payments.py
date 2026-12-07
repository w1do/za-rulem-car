from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.dates import local_day_expression, session_period
from app.modules.billing.enums import PaymentPurpose, PaymentStatus
from app.modules.billing.models import Payment


async def get_by_id(session: AsyncSession, payment_id: int) -> Payment | None:
    return await session.get(Payment, payment_id)


async def get_by_user_and_idempotency(
    session: AsyncSession, user_id: int, idempotency_key: str
) -> Payment | None:
    return await session.scalar(
        select(Payment)
        .where(Payment.user_id == user_id)
        .where(Payment.idempotency_key == idempotency_key)
    )


async def get_pending_for_request(
    session: AsyncSession, request_id: int, purpose: PaymentPurpose
) -> Payment | None:
    return await session.scalar(
        select(Payment)
        .where(Payment.request_id == request_id)
        .where(Payment.purpose == purpose)
        .where(Payment.status.in_([PaymentStatus.created, PaymentStatus.pending]))
        .order_by(Payment.created_at.desc())
        .limit(1)
    )


async def find_for_webhook(
    session: AsyncSession, payment_id: int | None, provider_payment_id: str | None
) -> Payment | None:
    if payment_id is not None:
        payment = await session.get(Payment, payment_id)
        if payment is not None:
            return payment
    if provider_payment_id is not None:
        return await session.scalar(
            select(Payment).where(Payment.provider_payment_id == provider_payment_id)
        )
    return None


async def add(session: AsyncSession, payment: Payment) -> Payment:
    session.add(payment)
    await session.flush()
    return payment


async def daily_sums_between(
    session: AsyncSession, start: datetime, end: datetime, timezone: str
) -> dict[str, int]:
    start, end = session_period(session, start, end)
    day = local_day_expression(session, Payment.paid_at, timezone)
    rows = await session.execute(
        select(day, func.coalesce(func.sum(Payment.amount_minor), 0))
        .where(Payment.status == PaymentStatus.succeeded)
        .where(Payment.paid_at >= start, Payment.paid_at <= end)
        .group_by(day)
    )
    return {str(day): int(total or 0) for day, total in rows if day is not None}
