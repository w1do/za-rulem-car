from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ConflictError, NotFoundError
from app.common.money import validate_minor_amount
from app.modules.billing.enums import PlanInterval
from app.modules.billing.models import Plan
from app.modules.billing.repository import plans as plans_repo
from app.modules.identity.models import User
from app.modules.identity.service import audit as audit_service


@dataclass(frozen=True)
class PlanInput:
    code: str
    name: str
    description: str | None
    price_minor: int
    interval: PlanInterval
    features: list[str]
    is_active: bool


@dataclass(frozen=True)
class PlanPatch:
    name: str | None
    description: str | None
    price_minor: int | None
    interval: PlanInterval | None
    features: list[str] | None
    is_active: bool | None


async def list_public(session: AsyncSession) -> list[Plan]:
    return await plans_repo.list_active(session)


async def list_all(session: AsyncSession) -> list[Plan]:
    return await plans_repo.list_all(session)


async def get_active(session: AsyncSession, code: str) -> Plan:
    plan = await plans_repo.get_active_by_code(session, code)
    if plan is None:
        raise NotFoundError("Тариф не найден или снят с продажи")
    return plan


async def create(session: AsyncSession, actor: User, payload: PlanInput, ip: str | None) -> Plan:
    validate_minor_amount(payload.price_minor, "price_minor")
    if await plans_repo.get_by_code(session, payload.code) is not None:
        raise ConflictError("Тариф с таким кодом уже существует")
    plan = Plan(
        code=payload.code,
        name=payload.name,
        description=payload.description,
        price_minor=payload.price_minor,
        interval=payload.interval,
        features=payload.features,
        is_active=payload.is_active,
    )
    await plans_repo.add(session, plan)
    await audit_service.record(
        session,
        actor=actor,
        action="plan.create",
        entity_type="plan",
        entity_id=plan.code,
        payload={
            "price_minor": plan.price_minor,
            "interval": plan.interval.value,
            "features": plan.features,
        },
        ip=ip,
    )
    return plan


async def update(
    session: AsyncSession, actor: User, plan_id: int, patch: PlanPatch, ip: str | None
) -> Plan:
    plan = await plans_repo.get_by_id(session, plan_id)
    if plan is None:
        raise NotFoundError("Тариф не найден")
    if patch.price_minor is not None:
        plan.price_minor = validate_minor_amount(patch.price_minor, "price_minor")
    if patch.name is not None:
        plan.name = patch.name
    if patch.description is not None:
        plan.description = patch.description
    if patch.interval is not None:
        plan.interval = patch.interval
    if patch.features is not None:
        plan.features = patch.features
    if patch.is_active is not None:
        plan.is_active = patch.is_active
    await session.flush()
    await audit_service.record(
        session,
        actor=actor,
        action="plan.update",
        entity_type="plan",
        entity_id=plan.code,
        payload={
            "price_minor": plan.price_minor,
            "interval": plan.interval.value,
            "is_active": plan.is_active,
        },
        ip=ip,
    )
    return plan
