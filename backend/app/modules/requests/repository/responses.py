from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.requests.enums import ResponseStatus
from app.modules.requests.models import Response


async def add(session: AsyncSession, response: Response) -> Response:
    session.add(response)
    await session.flush()
    return response


async def get(session: AsyncSession, response_id: int) -> Response | None:
    return await session.get(Response, response_id)


async def get_by_request_and_executor(
    session: AsyncSession, request_id: int, executor_user_id: int
) -> Response | None:
    return await session.scalar(
        select(Response)
        .where(Response.request_id == request_id)
        .where(Response.executor_user_id == executor_user_id)
    )


async def list_for_request(session: AsyncSession, request_id: int) -> list[Response]:
    return list(
        (
            await session.scalars(
                select(Response)
                .where(Response.request_id == request_id)
                .where(Response.status != ResponseStatus.withdrawn)
                .order_by(Response.created_at.asc())
            )
        )
        .unique()
        .all()
    )


async def count_active(session: AsyncSession, request_id: int) -> int:
    total = await session.scalar(
        select(func.count())
        .select_from(Response)
        .where(Response.request_id == request_id)
        .where(Response.status.in_([ResponseStatus.pending, ResponseStatus.accepted]))
    )
    return int(total or 0)
