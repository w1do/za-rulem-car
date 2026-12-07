from datetime import datetime
from typing import Any

from sqlalchemy import ColumnElement, Select, and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.dates import local_day_expression, session_period
from app.common.enums import ServiceType, UrgencyLevel
from app.common.pagination import PageParams, fetch_page
from app.modules.requests.enums import ModerationStatus, RequestStatus
from app.modules.requests.models import ServiceRequest

VISIBLE_STATUSES = (RequestStatus.new, RequestStatus.has_responses)


def visibility_conditions() -> list[ColumnElement[bool]]:
    return [
        ServiceRequest.published_at.is_not(None),
        ServiceRequest.moderation_status != ModerationStatus.rejected,
        ServiceRequest.status.in_(VISIBLE_STATUSES),
    ]


def _bbox_conditions(
    min_lat: float | None, max_lat: float | None, min_lon: float | None, max_lon: float | None
) -> list[ColumnElement[bool]]:
    conditions: list[ColumnElement[bool]] = []
    if min_lat is not None and max_lat is not None:
        conditions.append(ServiceRequest.lat.between(min_lat, max_lat))
    if min_lon is not None and max_lon is not None:
        conditions.append(ServiceRequest.lon.between(min_lon, max_lon))
    return conditions


async def add(session: AsyncSession, request: ServiceRequest) -> ServiceRequest:
    session.add(request)
    await session.flush()
    return request


async def get(session: AsyncSession, request_id: int) -> ServiceRequest | None:
    return await session.get(ServiceRequest, request_id)


async def list_public(
    session: AsyncSession,
    *,
    min_lat: float | None = None,
    max_lat: float | None = None,
    min_lon: float | None = None,
    max_lon: float | None = None,
    service_type: ServiceType | None = None,
    status: RequestStatus | None = None,
) -> tuple[list[ServiceRequest], int]:
    conditions = [
        *visibility_conditions(),
        *_bbox_conditions(min_lat, max_lat, min_lon, max_lon),
    ]
    if service_type is not None:
        conditions.append(ServiceRequest.service_type == service_type)
    if status is not None:
        conditions.append(ServiceRequest.status == status)
    statement = (
        select(ServiceRequest)
        .where(and_(*conditions))
        .order_by(ServiceRequest.created_at.desc(), ServiceRequest.id.desc())
    )
    rows = (await session.scalars(statement)).unique().all()
    return list(rows), len(rows)


async def list_for_client(session: AsyncSession, user_id: int, email: str) -> list[ServiceRequest]:
    statement = (
        select(ServiceRequest)
        .where(
            or_(
                ServiceRequest.client_user_id == user_id,
                and_(
                    ServiceRequest.client_user_id.is_(None),
                    func.lower(ServiceRequest.contact_email) == email,
                ),
            )
        )
        .order_by(ServiceRequest.created_at.desc(), ServiceRequest.id.desc())
    )
    return list((await session.scalars(statement)).unique().all())


async def list_for_executor(
    session: AsyncSession,
    *,
    min_lat: float | None = None,
    max_lat: float | None = None,
    min_lon: float | None = None,
    max_lon: float | None = None,
    service_type: ServiceType | None = None,
) -> tuple[list[ServiceRequest], int]:
    return await list_public(
        session,
        min_lat=min_lat,
        max_lat=max_lat,
        min_lon=min_lon,
        max_lon=max_lon,
        service_type=service_type,
    )


SORT_FIELDS = {
    "created_at": ServiceRequest.created_at,
    "updated_at": ServiceRequest.updated_at,
    "status": ServiceRequest.status,
    "urgency": ServiceRequest.urgency,
}


def _sort_expression(sort: str) -> ColumnElement[Any]:
    field = sort.removeprefix("-")
    column = SORT_FIELDS.get(field, ServiceRequest.created_at)
    return column.desc() if sort.startswith("-") else column.asc()


def hot_condition(deadline: datetime) -> ColumnElement[bool]:
    return or_(
        ServiceRequest.urgency != UrgencyLevel.standard,
        and_(
            ServiceRequest.responses_count == 0,
            ServiceRequest.created_at < deadline,
        ),
    )


def overdue_condition(deadline: datetime) -> ColumnElement[bool]:
    return and_(
        ServiceRequest.responses_count == 0,
        ServiceRequest.created_at < deadline,
        ServiceRequest.status.in_(VISIBLE_STATUSES),
    )


async def list_admin(
    session: AsyncSession,
    *,
    q: str | None,
    service_type: ServiceType | None,
    status: RequestStatus | None,
    hot: bool,
    deadline: datetime,
    sort: str,
    params: PageParams,
) -> tuple[list[ServiceRequest], int]:
    statement: Select[tuple[ServiceRequest]] = select(ServiceRequest)
    if q:
        pattern = f"%{q.strip().lower()}%"
        statement = statement.where(
            or_(
                func.lower(ServiceRequest.contact_name).like(pattern),
                func.lower(ServiceRequest.contact_phone).like(pattern),
                func.lower(func.coalesce(ServiceRequest.contact_email, "")).like(pattern),
            )
        )
    if service_type is not None:
        statement = statement.where(ServiceRequest.service_type == service_type)
    if status is not None:
        statement = statement.where(ServiceRequest.status == status)
    if hot:
        statement = statement.where(hot_condition(deadline))
    statement = statement.order_by(_sort_expression(sort), ServiceRequest.id.desc())
    return await fetch_page(session, statement, params)


async def daily_counts_between(
    session: AsyncSession, start: datetime, end: datetime, timezone: str
) -> dict[str, int]:
    start, end = session_period(session, start, end)
    day = local_day_expression(session, ServiceRequest.created_at, timezone)
    rows = await session.execute(
        select(day, func.count())
        .where(ServiceRequest.created_at >= start, ServiceRequest.created_at <= end)
        .group_by(day)
    )
    return {str(day): int(count) for day, count in rows}


async def count_by_client_ids(
    session: AsyncSession, user_ids: list[int]
) -> dict[int, int]:
    if not user_ids:
        return {}
    rows = await session.execute(
        select(ServiceRequest.client_user_id, func.count())
        .where(ServiceRequest.client_user_id.in_(user_ids))
        .group_by(ServiceRequest.client_user_id)
    )
    return {int(client_id): int(count) for client_id, count in rows if client_id is not None}
