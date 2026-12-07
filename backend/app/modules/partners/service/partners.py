import re
from dataclasses import dataclass, field
from datetime import UTC, date, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ConflictError, NotFoundError, ValidationFailedError
from app.common.geo import inside_area
from app.common.pagination import PageParams
from app.common.security import hash_value
from app.common.settings import Settings
from app.modules.identity.models import User
from app.modules.identity.service import audit as audit_service
from app.modules.partners.enums import ModerationStatus, PartnerCategory
from app.modules.partners.models import Partner, PartnerLink
from app.modules.partners.repository import ads as ads_repo
from app.modules.partners.repository import partners as partners_repo

SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
MIN_RADIUS_KM = 1
MAX_RADIUS_KM = 100


@dataclass(frozen=True)
class LinkInput:
    title: str
    target_url: str
    is_active: bool = True
    valid_from: datetime | None = None
    valid_to: datetime | None = None


@dataclass(frozen=True)
class PartnerInput:
    slug: str
    name: str
    category: PartnerCategory
    description: str | None
    address: str
    lat: float
    lon: float
    phone: str | None
    website_url: str | None
    logo_url: str | None
    is_ad: bool
    is_active: bool
    moderation_status: ModerationStatus
    links: list[LinkInput] = field(default_factory=list)


@dataclass(frozen=True)
class PartnerPatch:
    name: str | None
    category: PartnerCategory | None
    description: str | None
    address: str | None
    lat: float | None
    lon: float | None
    phone: str | None
    website_url: str | None
    logo_url: str | None
    is_ad: bool | None
    is_active: bool | None
    moderation_status: ModerationStatus | None
    links: list[LinkInput] | None


@dataclass(frozen=True)
class NearbyPartner:
    id: int
    name: str
    category: PartnerCategory
    address: str
    distance_km: float
    is_ad: bool


def utcnow() -> datetime:
    return datetime.now(UTC)


def _validate_coordinates(lat: float, lon: float, settings: Settings) -> None:
    if not inside_area(
        lat,
        lon,
        min_lat=settings.service_area_min_lat,
        max_lat=settings.service_area_max_lat,
        min_lon=settings.service_area_min_lon,
        max_lon=settings.service_area_max_lon,
    ):
        raise ValidationFailedError(
            details=[{"field": "lat", "message": "Точка вне зоны обслуживания"}]
        )


def _validate_slug(slug: str) -> None:
    if not SLUG_PATTERN.match(slug):
        raise ValidationFailedError(
            details=[
                {
                    "field": "slug",
                    "message": "Латиница в нижнем регистре, цифры и дефисы",
                }
            ]
        )


def _links_from(inputs: list[LinkInput]) -> list[PartnerLink]:
    return [
        PartnerLink(
            title=item.title,
            target_url=item.target_url,
            is_active=item.is_active,
            valid_from=item.valid_from,
            valid_to=item.valid_to,
        )
        for item in inputs
    ]


async def nearby(
    session: AsyncSession,
    settings: Settings,
    *,
    lat: float,
    lon: float,
    radius_km: int,
    ip: str | None,
) -> list[NearbyPartner]:
    if not MIN_RADIUS_KM <= radius_km <= MAX_RADIUS_KM:
        raise ValidationFailedError(
            details=[
                {
                    "field": "radius_km",
                    "message": f"Радиус поиска — от {MIN_RADIUS_KM} до {MAX_RADIUS_KM} км",
                }
            ]
        )
    has_geo = session.get_bind().dialect.name == "postgresql"
    if not has_geo:
        raise ValidationFailedError(
            details=[{"field": "radius_km", "message": "Геопоиск доступен только с PostGIS"}]
        )

    rows = await partners_repo.nearby(session, lat, lon, radius_km)
    day = date.today()
    result: list[NearbyPartner] = []
    for row in rows:
        result.append(
            NearbyPartner(
                id=int(row.id),
                name=str(row.name),
                category=PartnerCategory(row.category),
                address=str(row.address),
                distance_km=round(float(row.distance_km), 2),
                is_ad=bool(row.is_ad),
            )
        )
        if ip:
            await ads_repo.register_impression(
                session, f"partner:{row.id}", hash_value(ip, settings.ip_hash_salt), day
            )
    return result


async def get_public(session: AsyncSession, slug: str) -> Partner:
    partner = await partners_repo.get_public_by_slug(session, slug)
    if partner is None:
        raise NotFoundError("Партнёр не найден")
    return partner


def active_links(partner: Partner, now: datetime) -> list[PartnerLink]:
    return [
        link
        for link in partner.links
        if link.is_active
        and (link.valid_from is None or link.valid_from <= now)
        and (link.valid_to is None or link.valid_to > now)
    ]


async def click_counts(session: AsyncSession, links: list[PartnerLink]) -> dict[int, int]:
    return await ads_repo.clicks_by_link(session, [link.id for link in links])


async def list_admin(
    session: AsyncSession,
    *,
    q: str | None,
    category: PartnerCategory | None,
    moderation_status: ModerationStatus | None,
    params: PageParams,
) -> tuple[list[Partner], int]:
    return await partners_repo.search_admin(
        session, q=q, category=category, moderation_status=moderation_status, params=params
    )


async def create(
    session: AsyncSession, actor: User, settings: Settings, payload: PartnerInput, ip: str | None
) -> Partner:
    _validate_slug(payload.slug)
    _validate_coordinates(payload.lat, payload.lon, settings)
    if await partners_repo.get_by_slug(session, payload.slug) is not None:
        raise ConflictError("Партнёр с таким slug уже существует")
    partner = Partner(
        slug=payload.slug,
        name=payload.name,
        category=payload.category,
        description=payload.description,
        address=payload.address,
        lat=payload.lat,
        lon=payload.lon,
        phone=payload.phone,
        website_url=payload.website_url,
        logo_url=payload.logo_url,
        is_ad=payload.is_ad,
        is_active=payload.is_active,
        moderation_status=payload.moderation_status,
        links=_links_from(payload.links),
    )
    await partners_repo.add(session, partner)
    await audit_service.record(
        session,
        actor=actor,
        action="partner.create",
        entity_type="partner",
        entity_id=partner.slug,
        payload={"category": partner.category.value, "moderation": partner.moderation_status.value},
        ip=ip,
    )
    return partner


async def update(
    session: AsyncSession,
    actor: User,
    settings: Settings,
    partner_id: int,
    patch: PartnerPatch,
    ip: str | None,
) -> Partner:
    partner = await partners_repo.get_by_id(session, partner_id)
    if partner is None:
        raise NotFoundError("Партнёр не найден")
    lat = patch.lat if patch.lat is not None else partner.lat
    lon = patch.lon if patch.lon is not None else partner.lon
    if patch.lat is not None or patch.lon is not None:
        _validate_coordinates(lat, lon, settings)
    partner.lat = lat
    partner.lon = lon
    if patch.name is not None:
        partner.name = patch.name
    if patch.category is not None:
        partner.category = patch.category
    if patch.description is not None:
        partner.description = patch.description
    if patch.address is not None:
        partner.address = patch.address
    if patch.phone is not None:
        partner.phone = patch.phone
    if patch.website_url is not None:
        partner.website_url = patch.website_url
    if patch.logo_url is not None:
        partner.logo_url = patch.logo_url
    if patch.is_ad is not None:
        partner.is_ad = patch.is_ad
    if patch.is_active is not None:
        partner.is_active = patch.is_active
    if patch.moderation_status is not None:
        partner.moderation_status = patch.moderation_status
    if patch.links is not None:
        partner.links = _links_from(patch.links)
    await session.flush()
    await audit_service.record(
        session,
        actor=actor,
        action="partner.update",
        entity_type="partner",
        entity_id=partner.slug,
        payload={"moderation": partner.moderation_status.value, "is_active": partner.is_active},
        ip=ip,
    )
    return partner
