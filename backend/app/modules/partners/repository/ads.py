from datetime import date, datetime
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as postgres_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.pagination import PageParams, fetch_page
from app.modules.partners.enums import BannerPlacement
from app.modules.partners.models import AdImpression, Banner, LinkClick, PartnerLink


def _ignore_insert(session: AsyncSession, model: type[Any]) -> Any:
    if session.get_bind().dialect.name == "postgresql":
        return postgres_insert(model)
    return sqlite_insert(model)


async def list_banners(
    session: AsyncSession, placement: BannerPlacement, now: datetime
) -> list[Banner]:
    return list(
        (
            await session.scalars(
                select(Banner)
                .where(Banner.placement == placement)
                .where(Banner.is_active.is_(True))
                .where((Banner.valid_from.is_(None)) | (Banner.valid_from <= now))
                .where((Banner.valid_to.is_(None)) | (Banner.valid_to > now))
                .order_by(Banner.created_at.desc())
            )
        )
        .unique()
        .all()
    )


async def list_all_banners(session: AsyncSession) -> list[Banner]:
    return list(
        (await session.scalars(select(Banner).order_by(Banner.created_at.desc()))).unique().all()
    )


async def get_banner(session: AsyncSession, banner_id: int) -> Banner | None:
    return await session.get(Banner, banner_id)


async def get_link(session: AsyncSession, link_id: int) -> PartnerLink | None:
    return await session.get(PartnerLink, link_id)


async def register_click(session: AsyncSession, link_id: int, ip_hash: str, day: date) -> None:
    statement = (
        _ignore_insert(session, LinkClick)
        .values(link_id=link_id, ip_hash=ip_hash, click_day=day)
        .on_conflict_do_nothing(index_elements=["link_id", "ip_hash", "click_day"])
    )
    await session.execute(statement)


async def register_impression(session: AsyncSession, subject: str, ip_hash: str, day: date) -> None:
    statement = (
        _ignore_insert(session, AdImpression)
        .values(subject=subject, ip_hash=ip_hash, impression_day=day)
        .on_conflict_do_nothing(index_elements=["subject", "ip_hash", "impression_day"])
    )
    await session.execute(statement)


async def search_banners_admin(
    session: AsyncSession, params: PageParams
) -> tuple[list[Banner], int]:
    statement = select(Banner).order_by(Banner.created_at.desc(), Banner.id.desc())
    return await fetch_page(session, statement, params)


async def clicks_between(session: AsyncSession, start: datetime, end: datetime) -> int:
    total = await session.scalar(
        select(func.count())
        .select_from(LinkClick)
        .where(LinkClick.created_at >= start, LinkClick.created_at <= end)
    )
    return int(total or 0)


async def impressions_between(session: AsyncSession, start: datetime, end: datetime) -> int:
    total = await session.scalar(
        select(func.count())
        .select_from(AdImpression)
        .where(AdImpression.created_at >= start, AdImpression.created_at <= end)
    )
    return int(total or 0)


async def clicks_by_link(session: AsyncSession, link_ids: list[int]) -> dict[int, int]:
    if not link_ids:
        return {}
    rows = await session.execute(
        select(LinkClick.link_id, func.count())
        .where(LinkClick.link_id.in_(link_ids))
        .group_by(LinkClick.link_id)
    )
    return {int(link_id): int(count) for link_id, count in rows}


async def link_ids_by_target_url(
    session: AsyncSession, target_urls: list[str], now: datetime
) -> dict[str, int]:
    if not target_urls:
        return {}
    rows = await session.scalars(
        select(PartnerLink)
        .where(PartnerLink.target_url.in_(target_urls))
        .where(PartnerLink.is_active.is_(True))
        .where((PartnerLink.valid_from.is_(None)) | (PartnerLink.valid_from <= now))
        .where((PartnerLink.valid_to.is_(None)) | (PartnerLink.valid_to > now))
        .order_by(PartnerLink.id)
    )
    mapping: dict[str, int] = {}
    for link in rows.unique().all():
        mapping.setdefault(link.target_url, link.id)
    return mapping
