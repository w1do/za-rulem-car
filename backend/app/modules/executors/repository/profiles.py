from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.executors.enums import VerificationStatus
from app.modules.executors.models import ExecutorProfile


async def get(session: AsyncSession, user_id: int) -> ExecutorProfile | None:
    return await session.get(ExecutorProfile, user_id)


async def add(session: AsyncSession, profile: ExecutorProfile) -> ExecutorProfile:
    session.add(profile)
    await session.flush()
    return profile


async def verification_by_user_ids(
    session: AsyncSession, user_ids: list[int]
) -> dict[int, VerificationStatus]:
    if not user_ids:
        return {}
    rows = await session.execute(
        select(ExecutorProfile.user_id, ExecutorProfile.verification_status).where(
            ExecutorProfile.user_id.in_(user_ids)
        )
    )
    return {row.user_id: row.verification_status for row in rows}
