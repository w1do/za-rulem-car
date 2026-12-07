from typing import Annotated

from fastapi import APIRouter, Path, Query, status

from app.common.db import SessionDep
from app.common.deps import MailerDep, OptionalUser, SettingsDep
from app.common.enums import ServiceType
from app.common.errors import error_responses
from app.modules.billing.service import urgency as urgency_service
from app.modules.requests.api.schemas import (
    CreateRequestPayload,
    PublicMeta,
    PublicRequestItem,
    PublicRequestList,
    build_meta,
)
from app.modules.requests.enums import RequestStatus
from app.modules.requests.service import requests as requests_service

RequestId = Annotated[int, Path(description="Идентификатор заявки")]

router = APIRouter(prefix="/public", tags=["Публичные заявки"])


@router.get(
    "/meta",
    response_model=PublicMeta,
    summary="Справочники для фронтенда",
    description=(
        "Отдаёт типы услуг, уровни срочности с текущей надбавкой и список городов пилота. "
        "Используется формами и фильтрами карты."
    ),
    responses=error_responses(),
)
async def public_meta(session: SessionDep, settings: SettingsDep) -> PublicMeta:
    rule = await urgency_service.active_rule(session)
    amounts = dict(rule.amounts) if rule is not None else {}
    return build_meta(settings.city_list, amounts)


@router.get(
    "/requests",
    response_model=PublicRequestList,
    summary="Заявки на карте",
    description=(
        "Публичная лента заявок: координаты округлены до двух знаков, контакт скрыт. "
        "bbox задаётся как minLon,minLat,maxLon,maxLat, фильтры по типу услуги и статусу "
        "необязательны."
    ),
    responses=error_responses(422),
)
async def list_public_requests(
    session: SessionDep,
    bbox: str | None = Query(
        default=None, description="Область карты: minLon,minLat,maxLon,maxLat"
    ),
    service_type: ServiceType | None = Query(default=None, description="Тип услуги"),
    status_filter: RequestStatus | None = Query(
        default=None, alias="status", description="Статус заявки"
    ),
) -> PublicRequestList:
    items, total = await requests_service.list_public(
        session,
        bbox=requests_service.parse_bbox(bbox),
        service_type=service_type,
        status=status_filter,
    )
    return PublicRequestList(
        items=[PublicRequestItem.from_request(item) for item in items], total=total
    )


@router.post(
    "/requests",
    response_model=PublicRequestItem,
    status_code=status.HTTP_201_CREATED,
    summary="Создать заявку",
    description=(
        "Бесплатно создаёт заявку на доставку топлива или техпомощь. "
        "Если выбрана срочность с надбавкой, заявка ждёт оплаты и не публикуется на карте "
        "до подтверждения платежа. Для срочности фиксируется снимок правила и суммы."
    ),
    responses=error_responses(422),
)
async def create_request(
    payload: CreateRequestPayload,
    session: SessionDep,
    settings: SettingsDep,
    mailer: MailerDep,
    user: OptionalUser,
) -> PublicRequestItem:
    request = await requests_service.create_public_request(
        session,
        settings,
        mailer,
        requests_service.CreateRequestData(
            service_type=payload.service_type,
            lat=payload.lat,
            lon=payload.lon,
            contact_name=payload.contact_name,
            contact_phone=payload.contact_phone,
            contact_email=str(payload.contact_email) if payload.contact_email else None,
            comment=payload.comment,
            urgency=payload.urgency,
        ),
        user,
    )
    return PublicRequestItem.from_request(request)


@router.get(
    "/requests/{request_id}",
    response_model=PublicRequestItem,
    summary="Заявка публичного вида",
    description="Карточка опубликованной заявки без контакта и с округлёнными координатами.",
    responses=error_responses(404),
)
async def get_public_request(request_id: RequestId, session: SessionDep) -> PublicRequestItem:
    request = await requests_service.get_visible(session, request_id)
    return PublicRequestItem.from_request(request)
