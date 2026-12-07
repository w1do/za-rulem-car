from sqlalchemy.ext.asyncio import AsyncSession

from app.common.enums import ServiceType
from app.common.errors import NotFoundError
from app.common.mail import Mailer
from app.modules.billing.service import subscriptions as subscriptions_service
from app.modules.executors.models import ExecutorProfile
from app.modules.executors.service import profiles as profiles_service
from app.modules.identity.models import User
from app.modules.requests.models import Response, ServiceRequest
from app.modules.requests.repository import responses as responses_repo
from app.modules.requests.service import requests as requests_service


async def _gate(session: AsyncSession, user: User) -> ExecutorProfile:
    profile = await profiles_service.require_verified(session, user)
    await subscriptions_service.require_active(session, user.id)
    return profile


async def list_requests(
    session: AsyncSession,
    user: User,
    *,
    bbox: requests_service.BBox | None,
    service_type: ServiceType | None,
) -> tuple[list[ServiceRequest], int, dict[int, Response]]:
    await _gate(session, user)
    items, total = await requests_service.list_for_executor(session, bbox, service_type)
    my_responses = await responses_repo.by_executor_for_requests(
        session, user.id, [item.id for item in items]
    )
    return items, total, my_responses


async def respond(
    session: AsyncSession,
    user: User,
    *,
    mailer: Mailer,
    request_id: int,
    message: str,
    price_minor: int,
) -> Response:
    profile = await _gate(session, user)
    return await requests_service.create_response(
        session,
        user,
        request_id=request_id,
        executor_company_name=profile.company_name,
        executor_phone=profile.phone,
        message=message,
        price_minor=price_minor,
        mailer=mailer,
    )


async def withdraw(session: AsyncSession, user: User, response_id: int, mailer: Mailer) -> None:
    response = await responses_repo.get(session, response_id)
    if response is None or response.executor_user_id != user.id:
        raise NotFoundError("Отклик не найден")
    await requests_service.withdraw_response(session, user, response_id, mailer)
