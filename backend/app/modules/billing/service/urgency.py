from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.enums import UrgencyLevel
from app.common.errors import NotFoundError, ValidationFailedError
from app.common.money import MAX_AMOUNT_MINOR
from app.modules.billing.models import UrgencyRule
from app.modules.billing.repository import urgency as urgency_repo
from app.modules.identity.models import User
from app.modules.identity.service import audit as audit_service

PAID_LEVELS = (UrgencyLevel.urgent, UrgencyLevel.critical)


def utcnow() -> datetime:
    return datetime.now(UTC)


async def active_rule(session: AsyncSession) -> UrgencyRule | None:
    return await urgency_repo.get_active(session, utcnow())


def amount_for(rule: UrgencyRule | None, urgency: UrgencyLevel) -> int:
    if rule is None or urgency == UrgencyLevel.standard:
        return 0
    return int(rule.amounts.get(urgency.value, 0))


async def list_rules(session: AsyncSession) -> list[UrgencyRule]:
    return await urgency_repo.list_all(session)


def normalize_amounts(amounts: dict[str, int]) -> dict[str, int]:
    normalized = {UrgencyLevel.standard.value: 0}
    for level in PAID_LEVELS:
        value = int(amounts.get(level.value, 0))
        if value < 0 or value > MAX_AMOUNT_MINOR:
            raise ValidationFailedError(
                details=[
                    {
                        "field": f"amounts.{level.value}",
                        "message": f"Надбавка — от 0 до {MAX_AMOUNT_MINOR} копеек",
                    }
                ]
            )
        normalized[level.value] = value
    return normalized


async def create_rule(
    session: AsyncSession, actor: User, amounts: dict[str, int], ip: str | None
) -> UrgencyRule:
    normalized = normalize_amounts(amounts)
    now = utcnow()
    current = await urgency_repo.get_active(session, now)
    if current is not None:
        current.valid_to = now
        current.is_active = False

    rule = UrgencyRule(
        version=await urgency_repo.get_latest_version(session) + 1,
        amounts=normalized,
        valid_from=now,
        is_active=True,
        created_by_user_id=actor.id,
    )
    await urgency_repo.add(session, rule)
    await audit_service.record(
        session,
        actor=actor,
        action="urgency_rule.create",
        entity_type="urgency_rule",
        entity_id=rule.id,
        payload={"version": rule.version, "amounts": normalized},
        ip=ip,
    )
    return rule


async def deactivate_rule(
    session: AsyncSession, actor: User, rule_id: int, ip: str | None
) -> UrgencyRule:
    rule = await urgency_repo.get_by_id(session, rule_id)
    if rule is None:
        raise NotFoundError("Правило надбавки не найдено")
    if rule.is_active:
        rule.is_active = False
        rule.valid_to = utcnow()
        await session.flush()
        await audit_service.record(
            session,
            actor=actor,
            action="urgency_rule.deactivate",
            entity_type="urgency_rule",
            entity_id=rule.id,
            payload={"version": rule.version},
            ip=ip,
        )
    return rule
