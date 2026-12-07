from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.enums import ServiceType
from app.common.errors import ConflictError, ForbiddenError, NotFoundError, ValidationFailedError
from app.common.geo import inside_area
from app.common.settings import Settings
from app.modules.executors.enums import VerificationStatus
from app.modules.executors.models import ExecutorProfile
from app.modules.executors.repository import profiles as profiles_repo
from app.modules.identity.enums import Role
from app.modules.identity.models import User
from app.modules.identity.service import audit as audit_service
from app.modules.identity.service import users as users_service

MIN_RADIUS_KM = 1
MAX_RADIUS_KM = 500


@dataclass(frozen=True)
class ProfileInput:
    company_name: str
    description: str | None
    service_types: list[ServiceType]
    base_lat: float
    base_lon: float
    radius_km: int


@dataclass(frozen=True)
class VerificationInput:
    phone: str
    documents: list[dict[str, Any]]


def utcnow() -> datetime:
    return datetime.now(UTC)


async def create_profile(
    session: AsyncSession, user: User, settings: Settings, payload: ProfileInput
) -> ExecutorProfile:
    if await profiles_repo.get(session, user.id) is not None:
        raise ConflictError("Профиль исполнителя уже создан")
    if not MIN_RADIUS_KM <= payload.radius_km <= MAX_RADIUS_KM:
        raise ValidationFailedError(
            details=[
                {
                    "field": "radius_km",
                    "message": f"Радиус работы — от {MIN_RADIUS_KM} до {MAX_RADIUS_KM} км",
                }
            ]
        )
    if not inside_area(
        payload.base_lat,
        payload.base_lon,
        min_lat=settings.service_area_min_lat,
        max_lat=settings.service_area_max_lat,
        min_lon=settings.service_area_min_lon,
        max_lon=settings.service_area_max_lon,
    ):
        raise ValidationFailedError(
            details=[{"field": "base_lat", "message": "База вне зоны обслуживания"}]
        )
    if not payload.service_types:
        raise ValidationFailedError(
            details=[{"field": "service_types", "message": "Выберите хотя бы одну услугу"}]
        )

    profile = ExecutorProfile(
        user_id=user.id,
        company_name=payload.company_name,
        description=payload.description,
        service_types=[item.value for item in payload.service_types],
        base_lat=payload.base_lat,
        base_lon=payload.base_lon,
        radius_km=payload.radius_km,
        verification_status=VerificationStatus.none,
    )
    await profiles_repo.add(session, profile)
    await users_service.ensure_role(session, user.id, Role.executor)
    return profile


async def get_profile(session: AsyncSession, user: User) -> ExecutorProfile:
    profile = await profiles_repo.get(session, user.id)
    if profile is None:
        raise NotFoundError("Профиль исполнителя не создан")
    return profile


async def submit_verification(
    session: AsyncSession, user: User, payload: VerificationInput
) -> ExecutorProfile:
    profile = await get_profile(session, user)
    if not payload.documents:
        raise ValidationFailedError(
            details=[{"field": "documents", "message": "Приложите хотя бы один документ"}]
        )
    profile.phone = payload.phone
    profile.documents = payload.documents
    profile.verification_status = VerificationStatus.pending
    profile.verification_reason = None
    await session.flush()
    return profile


async def review_verification(
    session: AsyncSession,
    actor: User,
    executor_user_id: int,
    approved: bool,
    reason: str | None,
    ip: str | None,
) -> ExecutorProfile:
    profile = await profiles_repo.get(session, executor_user_id)
    if profile is None:
        raise NotFoundError("Профиль исполнителя не найден")
    profile.verification_status = (
        VerificationStatus.approved if approved else VerificationStatus.rejected
    )
    profile.verification_reason = None if approved else reason
    profile.verified_at = utcnow() if approved else None
    await session.flush()
    await audit_service.record(
        session,
        actor=actor,
        action="executor.verify",
        entity_type="executor_profile",
        entity_id=executor_user_id,
        payload={"approved": approved, "reason": reason},
        ip=ip,
    )
    return profile


async def require_verified(session: AsyncSession, user: User) -> ExecutorProfile:
    profile = await profiles_repo.get(session, user.id)
    if profile is None or profile.verification_status != VerificationStatus.approved:
        raise ForbiddenError("Отклики доступны только после верификации исполнителя")
    return profile
