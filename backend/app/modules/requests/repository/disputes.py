from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.requests.models import Dispute, DisputeEvent


async def add(session: AsyncSession, dispute: Dispute) -> Dispute:
    session.add(dispute)
    await session.flush()
    return dispute


async def get(session: AsyncSession, dispute_id: int) -> Dispute | None:
    return await session.get(Dispute, dispute_id)


async def list_all(session: AsyncSession) -> list[Dispute]:
    return list(
        (await session.scalars(select(Dispute).order_by(Dispute.created_at.desc()))).unique().all()
    )


async def add_event(
    session: AsyncSession,
    dispute_id: int,
    actor_user_id: int | None,
    action: str,
    comment: str | None,
) -> DisputeEvent:
    event = DisputeEvent(
        dispute_id=dispute_id, actor_user_id=actor_user_id, action=action, comment=comment
    )
    session.add(event)
    await session.flush()
    return event


async def events_for(
    session: AsyncSession, dispute_ids: list[int]
) -> dict[int, list[DisputeEvent]]:
    if not dispute_ids:
        return {}
    rows = await session.scalars(
        select(DisputeEvent)
        .where(DisputeEvent.dispute_id.in_(dispute_ids))
        .order_by(DisputeEvent.created_at.asc())
    )
    grouped: dict[int, list[DisputeEvent]] = {}
    for event in rows.unique().all():
        grouped.setdefault(event.dispute_id, []).append(event)
    return grouped
