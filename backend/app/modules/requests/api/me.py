from typing import Annotated

from fastapi import APIRouter, Path, status

from app.common.db import SessionDep
from app.common.deps import CurrentUser, MailerDep, SettingsDep
from app.common.errors import error_responses
from app.modules.billing.api.deps import GatewayDep
from app.modules.requests.api.schemas import (
    ClientRequestItem,
    ClientRequestList,
    DisputeCreatePayload,
    DisputeItem,
    ResponseItem,
    ResponseList,
    UrgencyCheckoutResponse,
)
from app.modules.requests.service import disputes as disputes_service
from app.modules.requests.service import payments as payments_service
from app.modules.requests.service import requests as requests_service

RequestId = Annotated[int, Path(description="Идентификатор заявки")]
ResponseId = Annotated[int, Path(description="Идентификатор отклика")]

router = APIRouter(prefix="/me", tags=["Кабинет клиента"])


@router.get(
    "/requests",
    response_model=ClientRequestList,
    summary="Мои заявки",
    description=(
        "Заявки текущего клиента в полном виде, включая контакт, снимок надбавки "
        "и статус её оплаты. Заявки, созданные без входа с этой почтой, тоже подтягиваются."
    ),
    responses=error_responses(401),
)
async def list_my_requests(session: SessionDep, user: CurrentUser) -> ClientRequestList:
    items = await requests_service.list_for_client(session, user)
    return ClientRequestList(
        items=[ClientRequestItem.from_request(item) for item in items], total=len(items)
    )


@router.get(
    "/requests/{request_id}",
    response_model=ClientRequestItem,
    summary="Заявка клиента",
    description=(
        "Полная карточка заявки текущего клиента: контакт, снимок надбавки и статус оплаты. "
        "Заявка другого клиента отвечает 404."
    ),
    responses=error_responses(401, 404),
)
async def get_my_request(
    request_id: RequestId, session: SessionDep, user: CurrentUser
) -> ClientRequestItem:
    request = await requests_service.get_owned(session, user, request_id)
    return ClientRequestItem.from_request(request)


@router.post(
    "/requests/{request_id}/cancel",
    response_model=ClientRequestItem,
    summary="Отменить заявку",
    description=(
        "Отменяет заявку клиента и уведомляет исполнителя, если отклик уже был принят. "
        "Заявку нельзя отменить, если она уже закрыта."
    ),
    responses=error_responses(401, 404, 409),
)
async def cancel_request(
    request_id: RequestId, session: SessionDep, user: CurrentUser, mailer: MailerDep
) -> ClientRequestItem:
    request = await requests_service.cancel(session, user, request_id, mailer)
    return ClientRequestItem.from_request(request)


@router.get(
    "/requests/{request_id}/responses",
    response_model=ResponseList,
    summary="Отклики по заявке",
    description="Список откликов исполнителей по заявке клиента.",
    responses=error_responses(401, 404),
)
async def list_request_responses(
    request_id: RequestId, session: SessionDep, user: CurrentUser
) -> ResponseList:
    responses = await requests_service.list_responses(session, user, request_id)
    return ResponseList(
        items=[ResponseItem.from_response(item) for item in responses], total=len(responses)
    )


@router.post(
    "/responses/{response_id}/accept",
    response_model=ResponseItem,
    summary="Принять отклик",
    description=(
        "Принимает выбранный отклик: заявка переходит в статус accepted, остальные отклики "
        "отклоняются, исполнитель получает уведомление."
    ),
    responses=error_responses(401, 404, 409),
)
async def accept_response(
    response_id: ResponseId, session: SessionDep, user: CurrentUser, mailer: MailerDep
) -> ResponseItem:
    response = await requests_service.accept_response(session, user, response_id, mailer)
    return ResponseItem.from_response(response)


@router.post(
    "/requests/{request_id}/urgency/checkout",
    response_model=UrgencyCheckoutResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Оплатить надбавку за срочность",
    description=(
        "Создаёт платёж на надбавку за срочность по заявке. Сумма берётся из снимка правила, "
        "зафиксированного при создании заявки. Повторный вызов в ожидании оплаты возвращает "
        "тот же платёж."
    ),
    responses=error_responses(401, 404, 409),
)
async def urgency_checkout(
    request_id: RequestId,
    session: SessionDep,
    settings: SettingsDep,
    user: CurrentUser,
    gateway: GatewayDep,
) -> UrgencyCheckoutResponse:
    payment = await payments_service.start_urgency_checkout(
        session, settings, user, request_id, gateway
    )
    return UrgencyCheckoutResponse(
        payment_id=str(payment.id), payment_url=payment.redirect_url or ""
    )


@router.post(
    "/requests/{request_id}/disputes",
    response_model=DisputeItem,
    status_code=status.HTTP_201_CREATED,
    summary="Открыть спор по заявке",
    description=(
        "Создаёт обращение в админке со статусом open и записью истории. "
        "Спор доступен только владельцу заявки."
    ),
    responses=error_responses(401, 404, 422),
)
async def open_dispute(
    request_id: RequestId, payload: DisputeCreatePayload, session: SessionDep, user: CurrentUser
) -> DisputeItem:
    dispute = await disputes_service.open(
        session, user, request_id, payload.reason, payload.comment
    )
    return DisputeItem.from_dispute(dispute)
