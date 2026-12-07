from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.dates import session_period
from app.modules.requests.enums import RequestStatus, ResponseStatus
from app.modules.requests.models import Response, ServiceRequest
from app.modules.requests.repository import requests as requests_repo
from app.modules.requests.repository import responses as responses_repo


@dataclass(frozen=True)
class RequestStats:
    total: int
    new: int
    overdue: int
    hot: int
    responses_total: int
    responses_accepted: int


async def stats(
    session: AsyncSession, period_start: datetime, period_end: datetime, deadline: datetime
) -> RequestStats:
    period_start, period_end = session_period(session, period_start, period_end)
    base = (
        select(func.count())
        .select_from(ServiceRequest)
        .where(
            ServiceRequest.created_at >= period_start,
            ServiceRequest.created_at <= period_end,
        )
    )
    total = await session.scalar(base)
    new = await session.scalar(base.where(ServiceRequest.status == RequestStatus.new))
    overdue = await session.scalar(base.where(requests_repo.overdue_condition(deadline)))
    hot = await session.scalar(base.where(requests_repo.hot_condition(deadline)))
    responses_total = await session.scalar(
        select(func.count())
        .select_from(Response)
        .where(Response.created_at >= period_start, Response.created_at <= period_end)
    )
    responses_accepted = await session.scalar(
        select(func.count())
        .select_from(Response)
        .where(Response.created_at >= period_start, Response.created_at <= period_end)
        .where(Response.status == ResponseStatus.accepted)
    )
    return RequestStats(
        total=int(total or 0),
        new=int(new or 0),
        overdue=int(overdue or 0),
        hot=int(hot or 0),
        responses_total=int(responses_total or 0),
        responses_accepted=int(responses_accepted or 0),
    )


async def daily_requests(
    session: AsyncSession, period_start: datetime, period_end: datetime, timezone: str
) -> dict[str, int]:
    return await requests_repo.daily_counts_between(
        session, period_start, period_end, timezone
    )


async def daily_responses(
    session: AsyncSession, period_start: datetime, period_end: datetime, timezone: str
) -> dict[str, int]:
    return await responses_repo.daily_counts_between(
        session, period_start, period_end, timezone
    )
