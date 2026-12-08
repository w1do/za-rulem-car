from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.dates import local_day_expression, session_period
from app.modules.requests.enums import ResponseStatus
from app.modules.requests.models import Response, ServiceRequest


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


async def by_executor_for_requests(
    session: AsyncSession, executor_user_id: int, request_ids: list[int]
) -> dict[int, Response]:
    if not request_ids:
        return {}
    rows = await session.scalars(
        select(Response)
        .where(Response.executor_user_id == executor_user_id)
        .where(Response.request_id.in_(request_ids))
    )
    return {response.request_id: response for response in rows.unique().all()}


async def list_for_executor(
    session: AsyncSession, executor_user_id: int
) -> list[tuple[Response, ServiceRequest]]:
    rows = await session.execute(
        select(Response, ServiceRequest)
        .join(ServiceRequest, ServiceRequest.id == Response.request_id)
        .where(Response.executor_user_id == executor_user_id)
        .order_by(Response.created_at.desc(), Response.id.desc())
    )
    return [(response, request) for response, request in rows]


async def accepted_counts_by_executor(
    session: AsyncSession, user_ids: list[int]
) -> dict[int, int]:
    if not user_ids:
        return {}
    rows = await session.execute(
        select(Response.executor_user_id, func.count())
        .where(Response.executor_user_id.in_(user_ids))
        .where(Response.status == ResponseStatus.accepted)
        .group_by(Response.executor_user_id)
    )
    return {int(user_id): int(count) for user_id, count in rows}


async def daily_counts_between(
    session: AsyncSession, start: datetime, end: datetime, timezone: str
) -> dict[str, int]:
    start, end = session_period(session, start, end)
    day = local_day_expression(session, Response.created_at, timezone)
    rows = await session.execute(
        select(day, func.count())
        .where(Response.created_at >= start, Response.created_at <= end)
        .group_by(day)
    )
    return {str(day): int(count) for day, count in rows}
