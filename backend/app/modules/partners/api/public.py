from typing import Annotated

from fastapi import APIRouter, Path, Query
from fastapi.responses import RedirectResponse

from app.common.db import SessionDep
from app.common.deps import ClientIp, SettingsDep
from app.common.errors import error_responses
from app.modules.partners.api.schemas import (
    BannerItem,
    BannerList,
    NearbyPartnerItem,
    NearbyPartnerList,
    PartnerView,
)
from app.modules.partners.enums import BannerPlacement
from app.modules.partners.service import ads as ads_service
from app.modules.partners.service import partners as partners_service

PartnerSlug = Annotated[str, Path(description="Адрес карточки партнёра на сайте")]
LinkId = Annotated[int, Path(description="Идентификатор партнёрской ссылки")]

router = APIRouter(prefix="/public", tags=["Партнёры и реклама"])


@router.get(
    "/partners/nearby",
    response_model=NearbyPartnerList,
    summary="Ближайшие партнёры",
    description=(
        "Автосервисы, заправки и службы рядом с точкой: сортировка по расстоянию, "
        "пометка is_ad для рекламных размещений. Геопоиск выполняется через PostGIS."
    ),
    responses=error_responses(422),
)
async def nearby_partners(
    session: SessionDep,
    settings: SettingsDep,
    ip: ClientIp,
    lat: float = Query(ge=-90, le=90, description="Широта точки поиска"),
    lon: float = Query(ge=-180, le=180, description="Долгота точки поиска"),
    radius_km: int = Query(default=10, ge=1, le=100, description="Радиус поиска в километрах"),
) -> NearbyPartnerList:
    items = await partners_service.nearby(
        session, settings, lat=lat, lon=lon, radius_km=radius_km, ip=ip
    )
    return NearbyPartnerList(
        items=[
            NearbyPartnerItem(
                id=item.id,
                name=item.name,
                category=item.category,
                address=item.address,
                distance_km=item.distance_km,
                is_ad=item.is_ad,
            )
            for item in items
        ]
    )


@router.get(
    "/banners",
    response_model=BannerList,
    summary="Баннеры размещения",
    description=(
        "Активные баннеры с учётом периода показа. У каждого элемента is_ad=true: "
        "фронт обязан показывать пометку о рекламе."
    ),
    responses=error_responses(422),
)
async def list_banners(
    session: SessionDep,
    settings: SettingsDep,
    ip: ClientIp,
    placement: BannerPlacement = Query(
        default=BannerPlacement.home,
        description="Где показывать: home, requests, partners или affiliate",
    ),
) -> BannerList:
    banners, link_ids = await ads_service.serve_banners(session, settings, placement, ip)
    return BannerList(
        items=[BannerItem.from_banner(banner, link_ids.get(banner.id)) for banner in banners]
    )


@router.get(
    "/partners/{slug}",
    response_model=PartnerView,
    summary="Карточка партнёра",
    description="Полная карточка опубликованного партнёра с активными партнёрскими ссылками.",
    responses=error_responses(404),
)
async def get_partner(slug: PartnerSlug, session: SessionDep) -> PartnerView:
    partner = await partners_service.get_public(session, slug)
    links = partners_service.active_links(partner, partners_service.utcnow())
    clicks = await partners_service.click_counts(session, links)
    return PartnerView.from_partner(partner, links, clicks)


@router.get(
    "/go/{link_id}",
    summary="Переход по партнёрской ссылке",
    description=(
        "Записывает переход в статистику партнёра (не чаще одного учёта на IP и ссылку "
        "в сутки) и отвечает редиректом 302 на целевой адрес."
    ),
    status_code=302,
    response_class=RedirectResponse,
    responses=error_responses(404),
)
async def go_to_partner(
    link_id: LinkId, session: SessionDep, settings: SettingsDep, ip: ClientIp
) -> RedirectResponse:
    target_url = await ads_service.register_click(session, settings, link_id, ip)
    return RedirectResponse(url=target_url, status_code=302)
