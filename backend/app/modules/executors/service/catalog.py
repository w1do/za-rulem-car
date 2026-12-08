from dataclasses import dataclass, field

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.enums import ServiceType
from app.common.errors import NotFoundError, ValidationFailedError
from app.common.pagination import PageParams
from app.modules.executors.models import ExecutorProfile
from app.modules.executors.repository import catalog as catalog_repo
from app.modules.executors.repository import geo as geo_repo
from app.modules.requests.repository import responses as responses_repo

DEFAULT_RADIUS_KM = 50


@dataclass(frozen=True)
class CatalogFilters:
    service_type: ServiceType | None = None
    city: str | None = None
    lat: float | None = None
    lon: float | None = None
    radius_km: int = DEFAULT_RADIUS_KM


@dataclass(frozen=True)
class CatalogPage:
    items: list[ExecutorProfile]
    total: int
    distances: dict[int, float] = field(default_factory=dict)
    deals: dict[int, int] = field(default_factory=dict)


@dataclass(frozen=True)
class CatalogCard:
    profile: ExecutorProfile
    deals: int


async def list_executors(
    session: AsyncSession, filters: CatalogFilters, params: PageParams
) -> CatalogPage:
    if (filters.lat is None) != (filters.lon is None):
        raise ValidationFailedError(
            details=[{"field": "lat", "message": "Для поиска рядом нужны и lat, и lon"}]
        )
    distances: dict[int, float] = {}
    user_ids: list[int] | None = None
    if filters.lat is not None and filters.lon is not None:
        distances = await geo_repo.distances_within_radius(
            session, filters.lat, filters.lon, filters.radius_km
        )
        user_ids = list(distances)
    items, total = await catalog_repo.list_public(
        session,
        service_type=filters.service_type,
        city=filters.city,
        user_ids=user_ids,
        params=params,
    )
    deals = await responses_repo.accepted_counts_by_executor(
        session, [item.user_id for item in items]
    )
    return CatalogPage(items=items, total=total, distances=distances, deals=deals)


async def get_executor(session: AsyncSession, user_id: int) -> CatalogCard:
    profile = await catalog_repo.get_public(session, user_id)
    if profile is None:
        raise NotFoundError("Исполнитель не найден")
    deals = await responses_repo.accepted_counts_by_executor(session, [user_id])
    return CatalogCard(profile=profile, deals=deals.get(user_id, 0))
