from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.billing.enums import SubscriptionStatus
from app.modules.billing.models import Plan, Subscription


async def get_active(session: AsyncSession, user_id: int, now: datetime) -> Subscription | None:
    return await session.scalar(
        select(Subscription)
        .where(Subscription.user_id == user_id)
        .where(Subscription.status == SubscriptionStatus.active)
        .where(Subscription.current_period_ends_at > now)
        .order_by(Subscription.current_period_ends_at.desc())
        .limit(1)
    )


async def get_latest(session: AsyncSession, user_id: int) -> Subscription | None:
    return await session.scalar(
        select(Subscription)
        .where(Subscription.user_id == user_id)
        .order_by(Subscription.created_at.desc())
        .limit(1)
    )


async def get_for_user_and_plan(
    session: AsyncSession, user_id: int, plan_id: int, now: datetime
) -> Subscription | None:
    return await session.scalar(
        select(Subscription)
        .where(Subscription.user_id == user_id)
        .where(Subscription.plan_id == plan_id)
        .where(Subscription.status == SubscriptionStatus.active)
        .where(Subscription.current_period_ends_at > now)
        .limit(1)
    )


async def plan_for_subscription(session: AsyncSession, subscription: Subscription) -> Plan | None:
    return await session.get(Plan, subscription.plan_id)


async def add(session: AsyncSession, subscription: Subscription) -> Subscription:
    session.add(subscription)
    await session.flush()
    return subscription


async def list_for_user(session: AsyncSession, user_id: int) -> list[Subscription]:
    return list(
        (
            await session.scalars(
                select(Subscription)
                .where(Subscription.user_id == user_id)
                .order_by(Subscription.created_at.desc())
            )
        )
        .unique()
        .all()
    )


async def latest_by_user_ids(
    session: AsyncSession, user_ids: list[int]
) -> dict[int, Subscription]:
    if not user_ids:
        return {}
    rows = await session.scalars(
        select(Subscription)
        .where(Subscription.user_id.in_(user_ids))
        .order_by(Subscription.user_id, Subscription.created_at.desc())
    )
    latest: dict[int, Subscription] = {}
    for subscription in rows.unique().all():
        latest.setdefault(subscription.user_id, subscription)
    return latest
