from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.enums import ServiceType, UrgencyLevel
from app.common.errors import ConflictError, NotFoundError, ValidationFailedError
from app.common.geo import inside_area
from app.common.mail import Mailer
from app.common.money import validate_minor_amount
from app.common.settings import Settings
from app.modules.billing.service import urgency as urgency_service
from app.modules.executors.service import notifications as notifications_service
from app.modules.identity.models import User
from app.modules.identity.service import users as users_service
from app.modules.requests.enums import (
    ModerationStatus,
    RequestStatus,
    ResponseStatus,
    UrgencyPaymentStatus,
)
from app.modules.requests.models import Response, ServiceRequest
from app.modules.requests.repository import requests as requests_repo
from app.modules.requests.repository import responses as responses_repo


@dataclass(frozen=True)
class BBox:
    min_lat: float
    max_lat: float
    min_lon: float
    max_lon: float


@dataclass(frozen=True)
class CreateRequestData:
    service_type: ServiceType
    lat: float
    lon: float
    contact_name: str
    contact_phone: str
    contact_email: str | None
    comment: str | None
    urgency: UrgencyLevel


def utcnow() -> datetime:
    return datetime.now(UTC)


def parse_bbox(value: str | None) -> BBox | None:
    if value is None or not value.strip():
        return None
    parts = [part.strip() for part in value.split(",")]
    if len(parts) != 4:
        raise ValidationFailedError(
            details=[{"field": "bbox", "message": "Формат: minLon,minLat,maxLon,maxLat"}]
        )
    try:
        min_lon, min_lat, max_lon, max_lat = (float(part) for part in parts)
    except ValueError as exc:
        raise ValidationFailedError(
            details=[{"field": "bbox", "message": "Координаты должны быть числами"}]
        ) from exc
    if not (-180 <= min_lon < max_lon <= 180 and -90 <= min_lat < max_lat <= 90):
        raise ValidationFailedError(
            details=[{"field": "bbox", "message": "Границы bbox заданы некорректно"}]
        )
    return BBox(min_lat=min_lat, max_lat=max_lat, min_lon=min_lon, max_lon=max_lon)


def owned_by(request: ServiceRequest, user: User) -> bool:
    if request.client_user_id is not None:
        return request.client_user_id == user.id
    if request.contact_email is None:
        return False
    return request.contact_email.lower() == user.email


async def create_public_request(
    session: AsyncSession,
    settings: Settings,
    mailer: Mailer,
    payload: CreateRequestData,
    user: User | None,
) -> ServiceRequest:
    if not inside_area(
        payload.lat,
        payload.lon,
        min_lat=settings.service_area_min_lat,
        max_lat=settings.service_area_max_lat,
        min_lon=settings.service_area_min_lon,
        max_lon=settings.service_area_max_lon,
    ):
        raise ValidationFailedError(
            details=[{"field": "lat", "message": "Точка вне зоны обслуживания"}]
        )

    rule = await urgency_service.active_rule(session)
    amount_minor = urgency_service.amount_for(rule, payload.urgency)
    needs_payment = amount_minor > 0
    now = utcnow()

    request = ServiceRequest(
        client_user_id=user.id if user is not None else None,
        service_type=payload.service_type,
        lat=payload.lat,
        lon=payload.lon,
        contact_name=payload.contact_name,
        contact_phone=payload.contact_phone,
        contact_email=payload.contact_email.lower() if payload.contact_email else None,
        comment=payload.comment,
        urgency=payload.urgency,
        urgency_rule_id=rule.id if rule is not None else None,
        urgency_rule_version=rule.version if rule is not None else None,
        urgency_amount_minor=amount_minor,
        urgency_payment_status=(
            UrgencyPaymentStatus.pending if needs_payment else UrgencyPaymentStatus.not_required
        ),
        status=RequestStatus.pending_payment if needs_payment else RequestStatus.new,
        moderation_status=ModerationStatus.pending,
        published_at=None if needs_payment else now,
    )
    await requests_repo.add(session, request)

    if request.published_at is not None:
        await _notify_nearby(session, mailer, request)
    return request


async def _notify_nearby(session: AsyncSession, mailer: Mailer, request: ServiceRequest) -> None:
    await notifications_service.notify_nearby_executors(
        session,
        mailer,
        lat=request.lat,
        lon=request.lon,
        subject=f"Новая заявка №{request.id}",
        body=(
            f"В вашем радиусе появилась заявка №{request.id} "
            f"({request.service_type.value}). Откройте ленту исполнителя."
        ),
    )


async def list_public(
    session: AsyncSession,
    *,
    bbox: BBox | None,
    service_type: ServiceType | None,
    status: RequestStatus | None,
) -> tuple[list[ServiceRequest], int]:
    return await requests_repo.list_public(
        session,
        min_lat=bbox.min_lat if bbox else None,
        max_lat=bbox.max_lat if bbox else None,
        min_lon=bbox.min_lon if bbox else None,
        max_lon=bbox.max_lon if bbox else None,
        service_type=service_type,
        status=status,
    )


async def get_visible(session: AsyncSession, request_id: int) -> ServiceRequest:
    request = await requests_repo.get(session, request_id)
    if request is None or request.published_at is None:
        raise NotFoundError("Заявка не найдена")
    if request.moderation_status == ModerationStatus.rejected:
        raise NotFoundError("Заявка не найдена")
    return request


async def list_for_client(session: AsyncSession, user: User) -> list[ServiceRequest]:
    return await requests_repo.list_for_client(session, user.id, user.email)


async def list_for_executor(
    session: AsyncSession, bbox: BBox | None, service_type: ServiceType | None
) -> tuple[list[ServiceRequest], int]:
    return await requests_repo.list_for_executor(
        session,
        min_lat=bbox.min_lat if bbox else None,
        max_lat=bbox.max_lat if bbox else None,
        min_lon=bbox.min_lon if bbox else None,
        max_lon=bbox.max_lon if bbox else None,
        service_type=service_type,
    )


async def get_owned(session: AsyncSession, user: User, request_id: int) -> ServiceRequest:
    request = await requests_repo.get(session, request_id)
    if request is None or not owned_by(request, user):
        raise NotFoundError("Заявка не найдена")
    return request


async def cancel(
    session: AsyncSession, user: User, request_id: int, mailer: Mailer
) -> ServiceRequest:
    request = await get_owned(session, user, request_id)
    if request.status in (RequestStatus.canceled, RequestStatus.rejected, RequestStatus.completed):
        raise ConflictError("Заявка уже закрыта")
    if request.status == RequestStatus.accepted and request.accepted_response_id is not None:
        accepted = await responses_repo.get(session, request.accepted_response_id)
        if accepted is not None:
            await _notify_executor(
                session,
                mailer,
                accepted.executor_user_id,
                subject=f"Заявка №{request.id} отменена клиентом",
                body="Клиент отменил заявку. Проверьте другие заявки в ленте.",
            )
    request.status = RequestStatus.canceled
    await session.flush()
    return request


async def list_responses(session: AsyncSession, user: User, request_id: int) -> list[Response]:
    await get_owned(session, user, request_id)
    return await responses_repo.list_for_request(session, request_id)


async def create_response(
    session: AsyncSession,
    user: User,
    *,
    request_id: int,
    executor_company_name: str,
    executor_phone: str | None,
    message: str,
    price_minor: int,
    mailer: Mailer,
) -> Response:
    validate_minor_amount(price_minor, "price_minor")
    request = await requests_repo.get(session, request_id)
    if request is None or request.published_at is None:
        raise ConflictError("Заявка недоступна для отклика")
    if request.status not in requests_repo.VISIBLE_STATUSES:
        raise ConflictError("Заявка недоступна для отклика")
    if owned_by(request, user):
        raise ConflictError("Нельзя откликнуться на собственную заявку")
    if await responses_repo.get_by_request_and_executor(session, request_id, user.id) is not None:
        raise ConflictError("Вы уже откликнулись на эту заявку")

    response = Response(
        request_id=request.id,
        executor_user_id=user.id,
        executor_company_name=executor_company_name,
        executor_phone=executor_phone,
        message=message,
        price_minor=price_minor,
        status=ResponseStatus.pending,
    )
    await responses_repo.add(session, response)
    request.responses_count = await responses_repo.count_active(session, request.id)
    if request.status == RequestStatus.new:
        request.status = RequestStatus.has_responses
    await session.flush()

    await _notify_client(
        session,
        mailer,
        request,
        subject=f"Новый отклик по заявке №{request.id}",
        body=f"Исполнитель «{executor_company_name}» откликнулся на вашу заявку.",
    )
    return response


async def accept_response(
    session: AsyncSession, user: User, response_id: int, mailer: Mailer
) -> Response:
    response = await responses_repo.get(session, response_id)
    if response is None:
        raise NotFoundError("Отклик не найден")
    request = await requests_repo.get(session, response.request_id)
    if request is None or not owned_by(request, user):
        raise NotFoundError("Отклик не найден")
    if response.status != ResponseStatus.pending:
        raise ConflictError("Отклик уже обработан")
    if request.status not in requests_repo.VISIBLE_STATUSES:
        raise ConflictError("Заявка уже закрыта")

    for item in await responses_repo.list_for_request(session, request.id):
        if item.id != response.id and item.status == ResponseStatus.pending:
            item.status = ResponseStatus.rejected
    response.status = ResponseStatus.accepted
    request.accepted_response_id = response.id
    request.status = RequestStatus.accepted
    await session.flush()

    await _notify_executor(
        session,
        mailer,
        response.executor_user_id,
        subject=f"Отклик по заявке №{request.id} принят",
        body="Клиент выбрал вас исполнителем. Свяжитесь с ним по указанным контактам.",
    )
    return response


async def withdraw_response(
    session: AsyncSession, user: User, response_id: int, mailer: Mailer
) -> None:
    response = await responses_repo.get(session, response_id)
    if response is None or response.executor_user_id != user.id:
        raise NotFoundError("Отклик не найден")
    if response.status == ResponseStatus.withdrawn:
        return

    request = await requests_repo.get(session, response.request_id)
    was_accepted = response.status == ResponseStatus.accepted
    response.status = ResponseStatus.withdrawn
    await session.flush()
    if request is not None:
        request.responses_count = await responses_repo.count_active(session, request.id)
        if was_accepted:
            request.accepted_response_id = None
            request.status = (
                RequestStatus.has_responses if request.responses_count > 0 else RequestStatus.new
            )
            if request.published_at is None and request.moderation_status != (
                ModerationStatus.rejected
            ):
                request.published_at = utcnow()
    await session.flush()

    if request is not None and was_accepted:
        await _notify_client(
            session,
            mailer,
            request,
            subject=f"Исполнитель отказался от заявки №{request.id}",
            body="Заявка снова в пуле, отклики продолжают приходить.",
        )


async def confirm_urgency_payment(session: AsyncSession, request_id: int) -> None:
    request = await requests_repo.get(session, request_id)
    if request is None:
        return
    if request.urgency_payment_status == UrgencyPaymentStatus.paid:
        return
    request.urgency_payment_status = UrgencyPaymentStatus.paid
    if request.status == RequestStatus.pending_payment:
        request.status = RequestStatus.new
    if request.published_at is None and request.moderation_status != ModerationStatus.rejected:
        request.published_at = utcnow()
    await session.flush()


async def mark_urgency_payment_pending(session: AsyncSession, request: ServiceRequest) -> None:
    request.urgency_payment_status = UrgencyPaymentStatus.pending
    await session.flush()


async def _notify_client(
    session: AsyncSession, mailer: Mailer, request: ServiceRequest, *, subject: str, body: str
) -> None:
    email = request.contact_email
    if email is None and request.client_user_id is not None:
        user = await users_service.get_user(session, request.client_user_id)
        email = user.email
    if email is not None:
        await mailer.send_notification(email, subject, body)


async def _notify_executor(
    session: AsyncSession, mailer: Mailer, user_id: int, *, subject: str, body: str
) -> None:
    user = await users_service.get_user(session, user_id)
    await mailer.send_notification(user.email, subject, body)
