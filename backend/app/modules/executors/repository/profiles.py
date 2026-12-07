from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.executors.models import ExecutorProfile


async def get(session: AsyncSession, user_id: int) -> ExecutorProfile | None:
    return await session.get(ExecutorProfile, user_id)


async def add(session: AsyncSession, profile: ExecutorProfile) -> ExecutorProfile:
    session.add(profile)
    await session.flush()
    return profile
