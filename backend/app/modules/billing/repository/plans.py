from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.billing.models import Plan


async def get_by_code(session: AsyncSession, code: str) -> Plan | None:
    return await session.scalar(select(Plan).where(Plan.code == code))


async def get_active_by_code(session: AsyncSession, code: str) -> Plan | None:
    return await session.scalar(
        select(Plan).where(Plan.code == code).where(Plan.is_active.is_(True))
    )


async def get_by_id(session: AsyncSession, plan_id: int) -> Plan | None:
    return await session.get(Plan, plan_id)


async def list_active(session: AsyncSession) -> list[Plan]:
    return list(
        (
            await session.scalars(
                select(Plan).where(Plan.is_active.is_(True)).order_by(Plan.price_minor)
            )
        )
        .unique()
        .all()
    )


async def list_all(session: AsyncSession) -> list[Plan]:
    return list((await session.scalars(select(Plan).order_by(Plan.price_minor))).unique().all())


async def add(session: AsyncSession, plan: Plan) -> Plan:
    session.add(plan)
    await session.flush()
    return plan
