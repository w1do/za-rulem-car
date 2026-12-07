import sqlalchemy as sa
from sqlalchemy import ColumnElement, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.pagination import PageParams, fetch_page
from app.modules.partners.enums import ModerationStatus, PartnerCategory
from app.modules.partners.models import Partner

NEARBY_LIMIT = 30

NEARBY_PARTNERS_SQL = sa.text(
    """
    SELECT id, name, category, address, is_ad,
           ST_Distance(location, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography) / 1000.0
               AS distance_km
    FROM partners
    WHERE moderation_status = 'approved'
      AND is_active
      AND ST_DWithin(
          location,
          ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography,
          :radius_m
      )
    ORDER BY distance_km
    LIMIT :limit
    """
)

PUBLISHED_CONDITIONS: list[ColumnElement[bool]] = [
    Partner.moderation_status == ModerationStatus.approved,
    Partner.is_active.is_(True),
]


async def get_by_slug(session: AsyncSession, slug: str) -> Partner | None:
    return await session.scalar(select(Partner).where(Partner.slug == slug))


async def get_public_by_slug(session: AsyncSession, slug: str) -> Partner | None:
    return await session.scalar(
        select(Partner).where(Partner.slug == slug).where(*PUBLISHED_CONDITIONS)
    )


async def get_by_id(session: AsyncSession, partner_id: int) -> Partner | None:
    return await session.get(Partner, partner_id)


async def nearby(
    session: AsyncSession, lat: float, lon: float, radius_km: int, limit: int = NEARBY_LIMIT
) -> list[sa.Row[tuple[int, str, str, str, bool, float]]]:
    result = await session.execute(
        NEARBY_PARTNERS_SQL,
        {"lat": lat, "lon": lon, "radius_m": radius_km * 1000, "limit": limit},
    )
    return list(result)


async def search_admin(
    session: AsyncSession,
    *,
    q: str | None,
    category: PartnerCategory | None,
    moderation_status: ModerationStatus | None,
    params: PageParams,
) -> tuple[list[Partner], int]:
    statement = select(Partner)
    if q:
        pattern = f"%{q.strip().lower()}%"
        statement = statement.where(
            or_(
                func.lower(Partner.name).like(pattern),
                func.lower(Partner.slug).like(pattern),
                func.lower(Partner.address).like(pattern),
            )
        )
    if category is not None:
        statement = statement.where(Partner.category == category)
    if moderation_status is not None:
        statement = statement.where(Partner.moderation_status == moderation_status)
    statement = statement.order_by(Partner.created_at.desc(), Partner.id.desc())
    return await fetch_page(session, statement, params)


async def add(session: AsyncSession, partner: Partner) -> Partner:
    session.add(partner)
    await session.flush()
    return partner
