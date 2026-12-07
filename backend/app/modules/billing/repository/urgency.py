from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.billing.models import UrgencyRule


async def get_active(session: AsyncSession, now: datetime) -> UrgencyRule | None:
    return await session.scalar(
        select(UrgencyRule)
        .where(UrgencyRule.is_active.is_(True))
        .where(UrgencyRule.valid_from <= now)
        .where((UrgencyRule.valid_to.is_(None)) | (UrgencyRule.valid_to > now))
        .order_by(UrgencyRule.version.desc())
        .limit(1)
    )


async def get_by_id(session: AsyncSession, rule_id: int) -> UrgencyRule | None:
    return await session.get(UrgencyRule, rule_id)


async def get_latest_version(session: AsyncSession) -> int:
    value = await session.scalar(
        select(UrgencyRule.version).order_by(UrgencyRule.version.desc()).limit(1)
    )
    return int(value or 0)


async def list_all(session: AsyncSession) -> list[UrgencyRule]:
    return list(
        (await session.scalars(select(UrgencyRule).order_by(UrgencyRule.version.desc())))
        .unique()
        .all()
    )


async def add(session: AsyncSession, rule: UrgencyRule) -> UrgencyRule:
    session.add(rule)
    await session.flush()
    return rule
