from dataclasses import dataclass
from datetime import UTC, date, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.dates import session_period
from app.common.errors import NotFoundError
from app.common.pagination import PageParams
from app.common.security import hash_value
from app.common.settings import Settings
from app.modules.identity.models import User
from app.modules.identity.service import audit as audit_service
from app.modules.partners.enums import BannerPlacement
from app.modules.partners.models import Banner
from app.modules.partners.repository import ads as ads_repo


@dataclass(frozen=True)
class BannerInput:
    placement: BannerPlacement
    title: str
    image_url: str
    target_url: str
    is_active: bool
    valid_from: datetime | None
    valid_to: datetime | None


@dataclass(frozen=True)
class BannerPatch:
    placement: BannerPlacement | None
    title: str | None
    image_url: str | None
    target_url: str | None
    is_active: bool | None
    valid_from: datetime | None
    valid_to: datetime | None


@dataclass(frozen=True)
class AdStats:
    clicks: int
    impressions: int


def utcnow() -> datetime:
    return datetime.now(UTC)


async def serve_banners(
    session: AsyncSession, settings: Settings, placement: BannerPlacement, ip: str | None
) -> tuple[list[Banner], dict[int, int]]:
    banners = await ads_repo.list_banners(session, placement, utcnow())
    if ip:
        day: date = utcnow().date()
        ip_hash = hash_value(ip, settings.ip_hash_salt)
        for banner in banners:
            await ads_repo.register_impression(session, f"banner:{banner.id}", ip_hash, day)
    return banners, await banner_link_ids(session, banners)


async def banner_link_ids(session: AsyncSession, banners: list[Banner]) -> dict[int, int]:
    links = await ads_repo.link_ids_by_target_url(
        session, [banner.target_url for banner in banners], utcnow()
    )
    return {
        banner.id: links[banner.target_url]
        for banner in banners
        if banner.target_url in links
    }


async def register_click(
    session: AsyncSession, settings: Settings, link_id: int, ip: str | None
) -> str:
    link = await ads_repo.get_link(session, link_id)
    now = utcnow()
    if link is None or not link.is_active:
        raise NotFoundError("Партнёрская ссылка не найдена")
    if link.valid_to is not None and link.valid_to <= now:
        raise NotFoundError("Партнёрская ссылка не найдена")
    if link.valid_from is not None and link.valid_from > now:
        raise NotFoundError("Партнёрская ссылка не найдена")
    if ip:
        await ads_repo.register_click(
            session, link.id, hash_value(ip, settings.ip_hash_salt), now.date()
        )
    return link.target_url


async def list_banners_admin(session: AsyncSession, params: PageParams) -> tuple[list[Banner], int]:
    return await ads_repo.search_banners_admin(session, params)


async def create_banner(
    session: AsyncSession, actor: User, payload: BannerInput, ip: str | None
) -> Banner:
    banner = Banner(
        placement=payload.placement,
        title=payload.title,
        image_url=payload.image_url,
        target_url=payload.target_url,
        is_active=payload.is_active,
        valid_from=payload.valid_from,
        valid_to=payload.valid_to,
    )
    session.add(banner)
    await session.flush()
    await audit_service.record(
        session,
        actor=actor,
        action="banner.create",
        entity_type="banner",
        entity_id=banner.id,
        payload={"placement": banner.placement.value, "title": banner.title},
        ip=ip,
    )
    return banner


async def update_banner(
    session: AsyncSession, actor: User, banner_id: int, patch: BannerPatch, ip: str | None
) -> Banner:
    banner = await ads_repo.get_banner(session, banner_id)
    if banner is None:
        raise NotFoundError("Баннер не найден")
    if patch.placement is not None:
        banner.placement = patch.placement
    if patch.title is not None:
        banner.title = patch.title
    if patch.image_url is not None:
        banner.image_url = patch.image_url
    if patch.target_url is not None:
        banner.target_url = patch.target_url
    if patch.is_active is not None:
        banner.is_active = patch.is_active
    if patch.valid_from is not None:
        banner.valid_from = patch.valid_from
    if patch.valid_to is not None:
        banner.valid_to = patch.valid_to
    await session.flush()
    await audit_service.record(
        session,
        actor=actor,
        action="banner.update",
        entity_type="banner",
        entity_id=banner.id,
        payload={"is_active": banner.is_active, "placement": banner.placement.value},
        ip=ip,
    )
    return banner


async def stats(session: AsyncSession, period_start: datetime, period_end: datetime) -> AdStats:
    period_start, period_end = session_period(session, period_start, period_end)
    return AdStats(
        clicks=await ads_repo.clicks_between(session, period_start, period_end),
        impressions=await ads_repo.impressions_between(session, period_start, period_end),
    )
