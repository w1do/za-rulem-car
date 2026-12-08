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
    city: str | None
    description: str | None
    service_types: list[ServiceType]
    base_lat: float
    base_lon: float
    radius_km: int
    phone: str | None
    is_available: bool = True


@dataclass(frozen=True)
class ProfilePatch:
    company_name: str | None
    city: str | None
    description: str | None
    service_types: list[ServiceType] | None
    base_lat: float | None
    base_lon: float | None
    radius_km: int | None
    phone: str | None
    is_available: bool | None


@dataclass(frozen=True)
class VerificationInput:
    phone: str
    documents: list[dict[str, Any]]


@dataclass(frozen=True)
class AdminProfilePatch:
    city: str | None
    description: str | None
    is_available: bool | None
    rating: float | None
    reviews_count: int | None


def utcnow() -> datetime:
    return datetime.now(UTC)


def _validate_profile(
    settings: Settings,
    *,
    radius_km: int,
    base_lat: float,
    base_lon: float,
    service_types: list[ServiceType],
) -> None:
    if not MIN_RADIUS_KM <= radius_km <= MAX_RADIUS_KM:
        raise ValidationFailedError(
            details=[
                {
                    "field": "radius_km",
                    "message": f"Радиус работы — от {MIN_RADIUS_KM} до {MAX_RADIUS_KM} км",
                }
            ]
        )
    if not inside_area(
        base_lat,
        base_lon,
        min_lat=settings.service_area_min_lat,
        max_lat=settings.service_area_max_lat,
        min_lon=settings.service_area_min_lon,
        max_lon=settings.service_area_max_lon,
    ):
        raise ValidationFailedError(
            details=[{"field": "base_lat", "message": "База вне зоны обслуживания"}]
        )
    if not service_types:
        raise ValidationFailedError(
            details=[{"field": "service_types", "message": "Выберите хотя бы одну услугу"}]
        )


async def create_profile(
    session: AsyncSession, user: User, settings: Settings, payload: ProfileInput
) -> ExecutorProfile:
    if await profiles_repo.get(session, user.id) is not None:
        raise ConflictError("Профиль исполнителя уже создан")
    _validate_profile(
        settings,
        radius_km=payload.radius_km,
        base_lat=payload.base_lat,
        base_lon=payload.base_lon,
        service_types=payload.service_types,
    )

    profile = ExecutorProfile(
        user_id=user.id,
        company_name=payload.company_name,
        city=(payload.city or "").strip(),
        description=payload.description,
        service_types=[item.value for item in payload.service_types],
        base_lat=payload.base_lat,
        base_lon=payload.base_lon,
        radius_km=payload.radius_km,
        is_available=payload.is_available,
        phone=payload.phone,
        verification_status=VerificationStatus.none,
    )
    await profiles_repo.add(session, profile)
    await users_service.ensure_role(session, user.id, Role.executor)
    return profile


async def update_profile(
    session: AsyncSession, user: User, settings: Settings, patch: ProfilePatch
) -> ExecutorProfile:
    profile = await get_profile(session, user)
    radius_km = patch.radius_km if patch.radius_km is not None else profile.radius_km
    base_lat = patch.base_lat if patch.base_lat is not None else profile.base_lat
    base_lon = patch.base_lon if patch.base_lon is not None else profile.base_lon
    service_types = (
        patch.service_types if patch.service_types is not None else profile.service_type_values
    )
    _validate_profile(
        settings,
        radius_km=radius_km,
        base_lat=base_lat,
        base_lon=base_lon,
        service_types=service_types,
    )
    profile.radius_km = radius_km
    profile.base_lat = base_lat
    profile.base_lon = base_lon
    profile.service_types = [item.value for item in service_types]
    if patch.company_name is not None:
        profile.company_name = patch.company_name
    if patch.city is not None:
        profile.city = patch.city.strip()
    if patch.description is not None:
        profile.description = patch.description
    if patch.phone is not None:
        profile.phone = patch.phone
    if patch.is_available is not None:
        profile.is_available = patch.is_available
    await session.flush()
    return profile


async def get_profile(session: AsyncSession, user: User) -> ExecutorProfile:
    profile = await profiles_repo.get(session, user.id)
    if profile is None:
        raise NotFoundError("Профиль исполнителя не создан")
    return profile


async def verification_statuses(
    session: AsyncSession, user_ids: list[int]
) -> dict[int, VerificationStatus]:
    return await profiles_repo.verification_by_user_ids(session, user_ids)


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


async def update_by_admin(
    session: AsyncSession,
    actor: User,
    executor_user_id: int,
    patch: AdminProfilePatch,
    ip: str | None,
) -> ExecutorProfile:
    profile = await profiles_repo.get(session, executor_user_id)
    if profile is None:
        raise NotFoundError("Профиль исполнителя не найден")
    payload: dict[str, Any] = {}
    if patch.city is not None:
        profile.city = patch.city.strip()
        payload["city"] = profile.city
    if patch.description is not None:
        profile.description = patch.description
        payload["description"] = profile.description
    if patch.is_available is not None:
        profile.is_available = patch.is_available
        payload["is_available"] = profile.is_available
    if patch.rating is not None:
        profile.rating = patch.rating
        payload["rating"] = profile.rating
    if patch.reviews_count is not None:
        profile.reviews_count = patch.reviews_count
        payload["reviews_count"] = profile.reviews_count
    await session.flush()
    await audit_service.record(
        session,
        actor=actor,
        action="executor.profile.update",
        entity_type="executor_profile",
        entity_id=executor_user_id,
        payload=payload,
        ip=ip,
    )
    return profile


async def require_verified(session: AsyncSession, user: User) -> ExecutorProfile:
    profile = await profiles_repo.get(session, user.id)
    if profile is None or profile.verification_status != VerificationStatus.approved:
        raise ForbiddenError("Отклики доступны только после верификации исполнителя")
    return profile
