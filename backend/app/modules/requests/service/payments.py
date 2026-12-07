from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ConflictError, NotFoundError
from app.common.settings import Settings
from app.modules.billing.models import Payment
from app.modules.billing.service import checkout as billing_checkout
from app.modules.billing.service.w1do import W1doGateway
from app.modules.identity.models import User
from app.modules.requests.enums import UrgencyPaymentStatus
from app.modules.requests.models import ServiceRequest
from app.modules.requests.repository import requests as requests_repo


async def start_urgency_checkout(
    session: AsyncSession,
    settings: Settings,
    user: User,
    request_id: int,
    gateway: W1doGateway,
) -> Payment:
    request = await requests_repo.get(session, request_id)
    if request is None or not _owned_by(request, user):
        raise NotFoundError("Заявка не найдена")
    if request.urgency_amount_minor <= 0:
        raise ConflictError("Для этой заявки надбавка за срочность не требуется")
    if request.urgency_payment_status == UrgencyPaymentStatus.paid:
        raise ConflictError("Надбавка за срочность уже оплачена")

    payment = await billing_checkout.start_urgency_checkout(
        session,
        user.id,
        request.id,
        request.urgency_amount_minor,
        gateway,
        settings.w1do_return_url,
    )
    request.urgency_payment_status = UrgencyPaymentStatus.pending
    await session.flush()
    return payment


def _owned_by(request: ServiceRequest, user: User) -> bool:
    if request.client_user_id is not None:
        return request.client_user_id == user.id
    return request.contact_email is not None and request.contact_email.lower() == user.email
