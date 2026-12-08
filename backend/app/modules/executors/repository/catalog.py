import sqlalchemy as sa
from sqlalchemy import ColumnElement, Select, and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.enums import ServiceType
from app.common.pagination import PageParams, fetch_page
from app.modules.executors.enums import VerificationStatus
from app.modules.executors.models import ExecutorProfile
from app.modules.identity.models import User

VISIBLE_CONDITIONS: list[ColumnElement[bool]] = [
    ExecutorProfile.verification_status == VerificationStatus.approved,
    User.is_active.is_(True),
]

LIST_CONDITIONS: list[ColumnElement[bool]] = [
    *VISIBLE_CONDITIONS,
    ExecutorProfile.is_available.is_(True),
]


def _base_statement() -> Select[ExecutorProfile]:
    return select(ExecutorProfile).join(User, User.id == ExecutorProfile.user_id)


def _service_type_condition(service_type: ServiceType) -> ColumnElement[bool]:
    # Услуги лежат JSON-массивом: точное совпадение значения в кавычках одинаково
    # разбирается PostgreSQL (JSONB::text) и SQLite, на котором идут тесты.
    return sa.cast(ExecutorProfile.service_types, sa.Text).like(f'%"{service_type.value}"%')


async def list_public(
    session: AsyncSession,
    *,
    service_type: ServiceType | None,
    city: str | None,
    user_ids: list[int] | None,
    params: PageParams,
) -> tuple[list[ExecutorProfile], int]:
    if user_ids is not None and not user_ids:
        return [], 0
    conditions = list(LIST_CONDITIONS)
    if service_type is not None:
        conditions.append(_service_type_condition(service_type))
    if city:
        # lower() на обеих сторонах: в PostgreSQL сравнение регистронезависимое,
        # на SQLite в тестах не падает на кириллице.
        conditions.append(func.lower(ExecutorProfile.city) == func.lower(city.strip()))
    statement = _base_statement().where(and_(*conditions))
    if user_ids is not None:
        statement = statement.where(ExecutorProfile.user_id.in_(user_ids))
        distance_rank = sa.case(
            {user_id: position for position, user_id in enumerate(user_ids)},
            value=ExecutorProfile.user_id,
        )
        statement = statement.order_by(distance_rank)
    else:
        statement = statement.order_by(
            ExecutorProfile.rating.desc().nulls_last(), ExecutorProfile.company_name.asc()
        )
    return await fetch_page(session, statement, params)


async def get_public(session: AsyncSession, user_id: int) -> ExecutorProfile | None:
    profile: ExecutorProfile | None = await session.scalar(
        _base_statement()
        .where(ExecutorProfile.user_id == user_id)
        .where(and_(*VISIBLE_CONDITIONS))
    )
    return profile
