import calendar
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import NotFoundError, SubscriptionRequiredError, ValidationFailedError
from app.modules.billing.enums import SubscriptionSource, SubscriptionStatus
from app.modules.billing.models import Payment, Plan, Subscription
from app.modules.billing.repository import plans as plans_repo
from app.modules.billing.repository import subscriptions as subscriptions_repo
from app.modules.identity.models import User
from app.modules.identity.service import audit as audit_service
from app.modules.identity.service import users as users_service


@dataclass(frozen=True)
class SubscriptionStatusView:
    plan_code: str | None
    status: str
    expires_at: datetime | None


def utcnow() -> datetime:
    return datetime.now(UTC)


def add_months(moment: datetime, months: int) -> datetime:
    month_index = moment.month - 1 + months
    year = moment.year + month_index // 12
    month = month_index % 12 + 1
    day = min(moment.day, calendar.monthrange(year, month)[1])
    return moment.replace(year=year, month=month, day=day)


async def status_for_user(session: AsyncSession, user_id: int) -> SubscriptionStatusView:
    now = utcnow()
    active = await subscriptions_repo.get_active(session, user_id, now)
    if active is not None:
        plan = await subscriptions_repo.plan_for_subscription(session, active)
        return SubscriptionStatusView(
            plan_code=plan.code if plan else None,
            status=SubscriptionStatus.active.value,
            expires_at=active.current_period_ends_at,
        )
    latest = await subscriptions_repo.get_latest(session, user_id)
    if latest is not None:
        plan = await subscriptions_repo.plan_for_subscription(session, latest)
        return SubscriptionStatusView(
            plan_code=plan.code if plan else None,
            status=latest.status.value,
            expires_at=latest.current_period_ends_at,
        )
    return SubscriptionStatusView(plan_code=None, status="none", expires_at=None)


async def statuses_by_ids(session: AsyncSession, user_ids: list[int]) -> dict[int, str]:
    latest = await subscriptions_repo.latest_by_user_ids(session, user_ids)
    now = utcnow()
    statuses: dict[int, str] = {}
    for user_id, subscription in latest.items():
        ends_at = subscription.current_period_ends_at
        if ends_at.tzinfo is None:
            ends_at = ends_at.replace(tzinfo=now.tzinfo)
        expired = subscription.status == SubscriptionStatus.active and ends_at <= now
        statuses[user_id] = (
            SubscriptionStatus.expired.value if expired else subscription.status.value
        )
    return statuses


async def active_subscription(session: AsyncSession, user_id: int) -> Subscription | None:
    return await subscriptions_repo.get_active(session, user_id, utcnow())


async def require_active(session: AsyncSession, user_id: int) -> Subscription:
    subscription = await active_subscription(session, user_id)
    if subscription is None:
        raise SubscriptionRequiredError("Для доступа к заявкам нужна активная подписка исполнителя")
    return subscription


async def activate_for_payment(session: AsyncSession, payment: Payment) -> Subscription | None:
    if payment.plan_id is None:
        return None
    plan = await plans_repo.get_by_id(session, payment.plan_id)
    if plan is None:
        return None

    now = utcnow()
    existing = await subscriptions_repo.get_active(session, payment.user_id, now)
    if existing is not None and existing.plan_id == plan.id:
        existing.current_period_ends_at = add_months(
            max(existing.current_period_ends_at, now), plan.period_months
        )
        await session.flush()
        return existing
    if existing is not None:
        existing.status = SubscriptionStatus.canceled
        existing.canceled_at = now

    subscription = Subscription(
        user_id=payment.user_id,
        plan_id=plan.id,
        status=SubscriptionStatus.active,
        source=SubscriptionSource.payment,
        started_at=now,
        current_period_ends_at=add_months(now, plan.period_months),
    )
    await subscriptions_repo.add(session, subscription)
    return subscription


async def manual_activate(
    session: AsyncSession,
    actor: User,
    user_id: int,
    plan_code: str,
    months: int,
    ip: str | None,
) -> Subscription:
    await users_service.get_user(session, user_id)
    plan = await plans_repo.get_by_code(session, plan_code)
    if plan is None:
        raise NotFoundError("Тариф не найден")
    if months < 1 or months > 36:
        raise ValidationFailedError(
            details=[{"field": "months", "message": "Срок активации — от 1 до 36 месяцев"}]
        )

    now = utcnow()
    existing = await subscriptions_repo.get_active(session, user_id, now)
    if existing is not None:
        existing.plan_id = plan.id
        existing.current_period_ends_at = add_months(
            max(existing.current_period_ends_at, now), months
        )
        subscription = existing
    else:
        subscription = Subscription(
            user_id=user_id,
            plan_id=plan.id,
            status=SubscriptionStatus.active,
            source=SubscriptionSource.manual,
            started_at=now,
            current_period_ends_at=add_months(now, months),
        )
        await subscriptions_repo.add(session, subscription)

    await audit_service.record(
        session,
        actor=actor,
        action="subscription.manual_activate",
        entity_type="subscription",
        entity_id=subscription.id,
        payload={
            "user_id": user_id,
            "plan_code": plan.code,
            "months": months,
            "period_ends_at": subscription.current_period_ends_at.isoformat(),
        },
        ip=ip,
    )
    return subscription


async def plan_for(session: AsyncSession, subscription: Subscription) -> Plan | None:
    return await subscriptions_repo.plan_for_subscription(session, subscription)
