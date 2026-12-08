from typing import Annotated

from fastapi import APIRouter, Path, Query, status

from app.common.db import SessionDep
from app.common.deps import CurrentUser, MailerDep, SettingsDep
from app.common.enums import ServiceType
from app.common.errors import error_responses
from app.modules.billing.service import subscriptions as subscriptions_service
from app.modules.executors.api.schemas import (
    ExecutorProfileInput,
    ExecutorProfilePatch,
    ExecutorProfileView,
    ExecutorSubscriptionView,
    VerificationPayload,
)
from app.modules.executors.service import feed as feed_service
from app.modules.executors.service import profiles as profiles_service
from app.modules.executors.service.profiles import ProfileInput, ProfilePatch, VerificationInput
from app.modules.requests.api.schemas import (
    ExecutorRequestItem,
    ExecutorRequestList,
    ResponseCreatePayload,
    ResponseItem,
)
from app.modules.requests.service import requests as requests_service

RequestId = Annotated[int, Path(description="Идентификатор заявки")]
ResponseId = Annotated[int, Path(description="Идентификатор отклика")]

router = APIRouter(prefix="/executor", tags=["Кабинет исполнителя"])


@router.post(
    "/profile",
    response_model=ExecutorProfileView,
    status_code=status.HTTP_201_CREATED,
    summary="Создать профиль исполнителя",
    description=(
        "Заводит профиль экипажа или автосервиса и выдаёт роль executor. "
        "Без профиля и пройденной верификации отклики недоступны."
    ),
    responses=error_responses(401, 409, 422),
)
async def create_profile(
    payload: ExecutorProfileInput,
    session: SessionDep,
    settings: SettingsDep,
    user: CurrentUser,
) -> ExecutorProfileView:
    profile = await profiles_service.create_profile(
        session,
        user,
        settings,
        ProfileInput(
            company_name=payload.company_name,
            city=payload.city,
            description=payload.description,
            phone=payload.phone,
            service_types=list(payload.service_types),
            base_lat=payload.base_lat,
            base_lon=payload.base_lon,
            radius_km=payload.radius_km,
            is_available=payload.is_available,
        ),
    )
    return ExecutorProfileView.from_profile(profile)


@router.patch(
    "/profile",
    response_model=ExecutorProfileView,
    summary="Изменить профиль исполнителя",
    description=(
        "Меняет название, описание, телефон, услуги, базу и радиус выезда. "
        "Профиль по-прежнему создаётся через POST, верификация при правке не сбрасывается."
    ),
    responses=error_responses(401, 404, 422),
)
async def update_profile(
    payload: ExecutorProfilePatch,
    session: SessionDep,
    settings: SettingsDep,
    user: CurrentUser,
) -> ExecutorProfileView:
    profile = await profiles_service.update_profile(
        session,
        user,
        settings,
        ProfilePatch(
            company_name=payload.company_name,
            city=payload.city,
            description=payload.description,
            phone=payload.phone,
            service_types=(
                list(payload.service_types) if payload.service_types is not None else None
            ),
            base_lat=payload.base_lat,
            base_lon=payload.base_lon,
            radius_km=payload.radius_km,
            is_available=payload.is_available,
        ),
    )
    return ExecutorProfileView.from_profile(profile)


@router.get(
    "/profile",
    response_model=ExecutorProfileView,
    summary="Мой профиль исполнителя",
    description="Возвращает профиль, статус верификации и причину отказа.",
    responses=error_responses(401, 404),
)
async def get_profile(session: SessionDep, user: CurrentUser) -> ExecutorProfileView:
    profile = await profiles_service.get_profile(session, user)
    return ExecutorProfileView.from_profile(profile)


@router.post(
    "/verification",
    response_model=ExecutorProfileView,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Отправить документы на верификацию",
    description=(
        "Принимает телефон и документы, переводит профиль в статус pending. "
        "Решение принимает администратор; до одобрения отклики закрыты с кодом 403."
    ),
    responses=error_responses(401, 404, 422),
)
async def submit_verification(
    payload: VerificationPayload, session: SessionDep, user: CurrentUser
) -> ExecutorProfileView:
    profile = await profiles_service.submit_verification(
        session,
        user,
        VerificationInput(
            phone=payload.phone,
            documents=[item.model_dump() for item in payload.documents],
        ),
    )
    return ExecutorProfileView.from_profile(profile)


@router.get(
    "/subscription",
    response_model=ExecutorSubscriptionView,
    summary="Статус подписки",
    description="Активный тариф, его окончание или последний известный статус подписки.",
    responses=error_responses(401),
)
async def get_subscription(session: SessionDep, user: CurrentUser) -> ExecutorSubscriptionView:
    view = await subscriptions_service.status_for_user(session, user.id)
    return ExecutorSubscriptionView(
        plan_code=view.plan_code, status=view.status, expires_at=view.expires_at
    )


@router.get(
    "/requests",
    response_model=ExecutorRequestList,
    summary="Лента заявок для отклика",
    description=(
        "Полные данные заявок: точные координаты и контакт клиента. "
        "Доступно только верифицированному исполнителю с активной подпиской: "
        "403 без верификации, 402 без подписки."
    ),
    responses=error_responses(401, 402, 403, 422),
)
async def list_executor_requests(
    session: SessionDep,
    user: CurrentUser,
    bbox: str | None = Query(
        default=None, description="Область карты: minLon,minLat,maxLon,maxLat"
    ),
    service_type: ServiceType | None = Query(default=None, description="Тип услуги"),
) -> ExecutorRequestList:
    items, total, my_responses = await feed_service.list_requests(
        session,
        user,
        bbox=requests_service.parse_bbox(bbox),
        service_type=service_type,
    )
    return ExecutorRequestList(
        items=[
            ExecutorRequestItem.from_request(item, my_responses.get(item.id)) for item in items
        ],
        total=total,
    )


@router.post(
    "/requests/{request_id}/responses",
    response_model=ResponseItem,
    status_code=status.HTTP_201_CREATED,
    summary="Откликнуться на заявку",
    description=(
        "Создаёт отклик с сообщением и ценой. Клиент получает уведомление. "
        "403 без верификации, 402 без активной подписки, 409 при повторном отклике "
        "или если заявка уже не в пуле."
    ),
    responses=error_responses(401, 402, 403, 404, 409, 422),
)
async def respond_to_request(
    request_id: RequestId,
    payload: ResponseCreatePayload,
    session: SessionDep,
    user: CurrentUser,
    mailer: MailerDep,
) -> ResponseItem:
    response = await feed_service.respond(
        session,
        user,
        mailer=mailer,
        request_id=request_id,
        message=payload.message,
        price_minor=payload.price_minor,
    )
    return ResponseItem.from_response(response)


@router.delete(
    "/responses/{response_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Отозвать отклик",
    description=(
        "Удаляет отклик исполнителя. Если отклик уже был принят, заявка возвращается в пул "
        "со статусом new, а клиент получает уведомление об отказе."
    ),
    responses=error_responses(401, 404),
)
async def withdraw_response(
    response_id: ResponseId, session: SessionDep, user: CurrentUser, mailer: MailerDep
) -> None:
    await feed_service.withdraw(session, user, response_id, mailer)
