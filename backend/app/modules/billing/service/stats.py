from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.dates import session_period
from app.modules.billing.enums import PaymentStatus, SubscriptionStatus
from app.modules.billing.models import Payment, Subscription
from app.modules.billing.repository import payments as payments_repo


@dataclass(frozen=True)
class SubscriptionStats:
    active: int
    new: int
    payments_minor: int


async def stats(
    session: AsyncSession, period_start: datetime, period_end: datetime
) -> SubscriptionStats:
    period_start, period_end = session_period(session, period_start, period_end)
    now = datetime.now(period_start.tzinfo or UTC)
    active = await session.scalar(
        select(func.count())
        .select_from(Subscription)
        .where(Subscription.status == SubscriptionStatus.active)
        .where(Subscription.current_period_ends_at > now)
    )
    new = await session.scalar(
        select(func.count())
        .select_from(Subscription)
        .where(Subscription.started_at >= period_start)
        .where(Subscription.started_at <= period_end)
    )
    payments_minor = await session.scalar(
        select(func.coalesce(func.sum(Payment.amount_minor), 0))
        .where(Payment.status == PaymentStatus.succeeded)
        .where(Payment.paid_at >= period_start)
        .where(Payment.paid_at <= period_end)
    )
    return SubscriptionStats(
        active=int(active or 0), new=int(new or 0), payments_minor=int(payments_minor or 0)
    )


async def daily_payments_minor(
    session: AsyncSession, period_start: datetime, period_end: datetime, timezone: str
) -> dict[str, int]:
    return await payments_repo.daily_sums_between(
        session, period_start, period_end, timezone
    )
