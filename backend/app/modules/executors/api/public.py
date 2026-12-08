from typing import Annotated

from fastapi import APIRouter, Path, Query

from app.common.db import SessionDep
from app.common.enums import ServiceType
from app.common.errors import error_responses
from app.common.pagination import PagedResponse, PageParamsDep
from app.modules.executors.api.schemas import PublicExecutorCard, PublicExecutorItem
from app.modules.executors.service import catalog as catalog_service
from app.modules.executors.service.catalog import CatalogFilters

ExecutorId = Annotated[int, Path(description="Идентификатор исполнителя")]

router = APIRouter(prefix="/public", tags=["Публичный каталог исполнителей"])


@router.get(
    "/executors",
    response_model=PagedResponse[PublicExecutorItem],
    summary="Каталог исполнителей",
    description=(
        "Верифицированные исполнители, которые сейчас принимают заявки. Фильтры по услуге, "
        "городу и расстоянию от точки (PostGIS): с lat/lon список сортируется по удалённости. "
        "Телефон и почта в каталог не попадают. Пустой результат — 200 с пустым списком."
    ),
    responses=error_responses(422),
)
async def list_public_executors(
    session: SessionDep,
    params: PageParamsDep,
    service_type: ServiceType | None = Query(default=None, description="Тип услуги"),
    city: str | None = Query(default=None, max_length=128, description="Город базы"),
    lat: float | None = Query(default=None, ge=-90, le=90, description="Широта точки поиска"),
    lon: float | None = Query(default=None, ge=-180, le=180, description="Долгота точки поиска"),
    radius_km: int = Query(
        default=catalog_service.DEFAULT_RADIUS_KM,
        ge=1,
        le=500,
        description="Радиус поиска в километрах",
    ),
) -> PagedResponse[PublicExecutorItem]:
    page = await catalog_service.list_executors(
        session,
        CatalogFilters(
            service_type=service_type,
            city=city,
            lat=lat,
            lon=lon,
            radius_km=radius_km,
        ),
        params,
    )
    return PagedResponse[PublicExecutorItem](
        items=[
            PublicExecutorItem.from_profile(
                item,
                deals=page.deals.get(item.user_id, 0),
                distance_km=page.distances.get(item.user_id),
            )
            for item in page.items
        ],
        total=page.total,
        page=params.page,
        per_page=params.per_page,
    )


@router.get(
    "/executors/{executor_id}",
    response_model=PublicExecutorCard,
    summary="Карточка исполнителя",
    description=(
        "Публичная карточка верифицированного исполнителя: услуги, город, рейтинг, "
        "доступность и описание. Телефон и почта не отдаются — контакт появляется только "
        "в принятом отклике. Неизвестный или неверифицированный исполнитель — 404."
    ),
    responses=error_responses(404),
)
async def get_public_executor(executor_id: ExecutorId, session: SessionDep) -> PublicExecutorCard:
    card = await catalog_service.get_executor(session, executor_id)
    return PublicExecutorCard.from_profile(card.profile, deals=card.deals)
