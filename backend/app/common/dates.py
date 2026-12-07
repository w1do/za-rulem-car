from datetime import UTC, date, datetime, time, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from sqlalchemy import ColumnElement, func
from sqlalchemy.ext.asyncio import AsyncSession


def local_day_bounds(zone: ZoneInfo, start_date: date, end_date: date) -> tuple[datetime, datetime]:
    start = datetime.combine(start_date, time.min, tzinfo=zone)
    end = datetime.combine(end_date, time.max, tzinfo=zone)
    return start, end


def session_period(
    session: AsyncSession, start: datetime, end: datetime
) -> tuple[datetime, datetime]:
    if session.get_bind().dialect.name == "postgresql":
        return start, end
    return start.astimezone(UTC).replace(tzinfo=None), end.astimezone(UTC).replace(tzinfo=None)


def local_day_expression(
    session: AsyncSession, column: Any, timezone: str
) -> ColumnElement[Any]:
    if session.get_bind().dialect.name == "postgresql":
        return func.date(func.timezone(timezone, column))
    offset = datetime.now(ZoneInfo(timezone)).utcoffset() or timedelta(0)
    hours = int(offset.total_seconds() // 3600)
    return func.date(column, f"{hours:+d} hours")
