from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.enums import ServiceType, UrgencyLevel
from app.common.errors import ConflictError, NotFoundError, ValidationFailedError
from app.common.mail import Mailer
from app.common.pagination import PageParams
from app.common.settings import Settings
from app.modules.identity.models import User
from app.modules.identity.service import audit as audit_service
from app.modules.requests.enums import ModerationStatus, RequestStatus
from app.modules.requests.models import ServiceRequest
from app.modules.requests.repository import requests as requests_repo
from app.modules.requests.service import requests as requests_service


@dataclass(frozen=True)
class AdminRequestPatch:
    status: RequestStatus | None
    urgency: UrgencyLevel | None
    comment: str | None
    contact_name: str | None
    contact_phone: str | None


def deadline_from(settings: Settings) -> datetime:
    return requests_service.utcnow() - timedelta(minutes=settings.response_deadline_minutes)


async def list_admin(
    session: AsyncSession,
    settings: Settings,
    *,
    q: str | None,
    service_type: ServiceType | None,
    status: RequestStatus | None,
    hot: bool,
    sort: str,
    params: PageParams,
) -> tuple[list[ServiceRequest], int]:
    if sort.removeprefix("-") not in requests_repo.SORT_FIELDS:
        raise ValidationFailedError(
            details=[
                {
                    "field": "sort",
                    "message": "Доступные поля: created_at, updated_at, status, urgency",
                }
            ]
        )
    return await requests_repo.list_admin(
        session,
        q=q,
        service_type=service_type,
        status=status,
        hot=hot,
        deadline=deadline_from(settings),
        sort=sort,
        params=params,
    )


async def requests_count_by_client(
    session: AsyncSession, user_ids: list[int]
) -> dict[int, int]:
    return await requests_repo.count_by_client_ids(session, user_ids)


async def update(
    session: AsyncSession, actor: User, request_id: int, patch: AdminRequestPatch, ip: str | None
) -> ServiceRequest:
    request = await requests_repo.get(session, request_id)
    if request is None:
        raise NotFoundError("Заявка не найдена")
    if patch.status is not None:
        request.status = patch.status
    if patch.urgency is not None:
        request.urgency = patch.urgency
    if patch.comment is not None:
        request.comment = patch.comment
    if patch.contact_name is not None:
        request.contact_name = patch.contact_name
    if patch.contact_phone is not None:
        request.contact_phone = patch.contact_phone
    await session.flush()
    await audit_service.record(
        session,
        actor=actor,
        action="request.update",
        entity_type="service_request",
        entity_id=request.id,
        payload={
            "status": request.status.value,
            "urgency": request.urgency.value,
            "contact_phone": request.contact_phone,
        },
        ip=ip,
    )
    return request


async def moderate(
    session: AsyncSession,
    actor: User,
    request_id: int,
    *,
    approved: bool,
    reason: str | None,
    mailer: Mailer,
    ip: str | None,
) -> ServiceRequest:
    request = await requests_repo.get(session, request_id)
    if request is None:
        raise NotFoundError("Заявка не найдена")
    if not approved:
        if not reason:
            raise ConflictError("Для отклонения укажите причину")
        request.moderation_status = ModerationStatus.rejected
        request.moderation_reason = reason
        request.status = RequestStatus.rejected
        request.published_at = None
    else:
        request.moderation_status = ModerationStatus.approved
        request.moderation_reason = None
        if (
            request.published_at is None
            and request.status != RequestStatus.pending_payment
            and request.status != RequestStatus.canceled
        ):
            request.published_at = requests_service.utcnow()
    await session.flush()
    await audit_service.record(
        session,
        actor=actor,
        action="request.moderate",
        entity_type="service_request",
        entity_id=request.id,
        payload={"approved": approved, "reason": reason},
        ip=ip,
    )
    if not approved and reason is not None:
        email = request.contact_email
        if email is not None:
            await mailer.send_notification(
                email,
                f"Заявка №{request.id} отклонена модератором",
                f"Причина: {reason}",
            )
    return request
