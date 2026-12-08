from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from app.common.enums import ServiceType
from app.modules.executors.enums import VerificationStatus
from app.modules.executors.models import ExecutorProfile
from app.modules.requests.enums import RequestStatus, ResponseStatus
from app.modules.requests.models import Response, ServiceRequest


class DocumentPayload(BaseModel):
    kind: str = Field(min_length=1, max_length=64, description="Тип документа: паспорт, СТС, ИНН")
    url: str = Field(min_length=1, max_length=2048, description="Ссылка на загруженный файл")


class ExecutorProfileInput(BaseModel):
    company_name: str = Field(min_length=2, max_length=255, description="Название компании или ИП")
    city: str | None = Field(
        default=None, max_length=128, description="Город базы — по нему ищут в каталоге"
    )
    description: str | None = Field(
        default=None, max_length=2000, description="Чем занимаетесь и какой парк"
    )
    phone: str | None = Field(
        default=None, min_length=5, max_length=32, description="Телефон для связи с клиентом"
    )
    service_types: list[ServiceType] = Field(min_length=1, description="Услуги, которые выполняете")
    base_lat: float = Field(ge=-90, le=90, description="Широта базы экипажа")
    base_lon: float = Field(ge=-180, le=180, description="Долгота базы экипажа")
    radius_km: int = Field(ge=1, le=500, description="Радиус выезда в километрах")
    is_available: bool = Field(default=True, description="Принимаете новые заявки")


class ExecutorProfilePatch(BaseModel):
    company_name: str | None = Field(
        default=None, min_length=2, max_length=255, description="Название компании или ИП"
    )
    city: str | None = Field(
        default=None, max_length=128, description="Город базы — по нему ищут в каталоге"
    )
    description: str | None = Field(
        default=None, max_length=2000, description="Чем занимаетесь и какой парк"
    )
    phone: str | None = Field(
        default=None, min_length=5, max_length=32, description="Телефон для связи с клиентом"
    )
    service_types: list[ServiceType] | None = Field(
        default=None, min_length=1, description="Услуги, которые выполняете"
    )
    base_lat: float | None = Field(default=None, ge=-90, le=90, description="Широта базы")
    base_lon: float | None = Field(default=None, ge=-180, le=180, description="Долгота базы")
    radius_km: int | None = Field(default=None, ge=1, le=500, description="Радиус выезда, км")
    is_available: bool | None = Field(
        default=None, description="Принимаете новые заявки: false скрывает из каталога"
    )


class VerificationPayload(BaseModel):
    phone: str = Field(min_length=5, max_length=32, description="Телефон для связи с клиентом")
    documents: list[DocumentPayload] = Field(
        min_length=1, description="Сканы или ссылки на документы"
    )


class ExecutorProfileView(BaseModel):
    user_id: int = Field(description="Идентификатор пользователя-исполнителя")
    company_name: str = Field(description="Название компании")
    city: str = Field(description="Город базы")
    description: str | None = Field(description="Описание")
    service_types: list[ServiceType] = Field(description="Услуги исполнителя")
    base_lat: float = Field(description="Широта базы")
    base_lon: float = Field(description="Долгота базы")
    radius_km: int = Field(description="Радиус выезда в километрах")
    is_available: bool = Field(description="Исполнитель принимает новые заявки")
    rating: float | None = Field(description="Рейтинг от 0 до 5; null, если оценок ещё нет")
    reviews_count: int = Field(description="Сколько отзывов учтено в рейтинге")
    phone: str | None = Field(description="Телефон из верификации")
    verification_status: VerificationStatus = Field(
        description="none, pending, approved или rejected"
    )
    verification_reason: str | None = Field(description="Причина отказа в верификации")
    verified_at: datetime | None = Field(description="Момент успешной верификации")
    documents_count: int = Field(description="Сколько документов загружено на проверку")

    @classmethod
    def from_profile(cls, profile: ExecutorProfile) -> "ExecutorProfileView":
        return cls(
            user_id=profile.user_id,
            company_name=profile.company_name,
            city=profile.city,
            description=profile.description,
            service_types=profile.service_type_values,
            base_lat=profile.base_lat,
            base_lon=profile.base_lon,
            radius_km=profile.radius_km,
            is_available=profile.is_available,
            rating=profile.rating,
            reviews_count=profile.reviews_count,
            phone=profile.phone,
            verification_status=profile.verification_status,
            verification_reason=profile.verification_reason,
            verified_at=profile.verified_at,
            documents_count=len(profile.documents or []),
        )


class ExecutorSubscriptionView(BaseModel):
    plan_code: str | None = Field(description="Код тарифа; null, если подписки не было")
    status: str = Field(description="active, expired, canceled, past_due или none")
    expires_at: datetime | None = Field(description="Окончание оплаченного периода")


def _public_fields(
    profile: ExecutorProfile, *, deals: int, distance_km: float | None
) -> dict[str, Any]:
    return {
        "id": profile.user_id,
        "display_name": profile.company_name,
        "city": profile.city,
        "service_types": profile.service_type_values,
        "rating": profile.rating,
        "reviews_count": profile.reviews_count,
        "deals_count": deals,
        "is_available": profile.is_available,
        "distance_km": distance_km,
    }


class PublicExecutorItem(BaseModel):
    """Карточка каталога: контактов нет, только публичные данные профиля."""

    id: int = Field(description="Идентификатор исполнителя")
    display_name: str = Field(description="Название компании для каталога")
    city: str = Field(description="Город базы")
    service_types: list[ServiceType] = Field(description="Услуги исполнителя")
    rating: float | None = Field(description="Рейтинг от 0 до 5; null, если оценок ещё нет")
    reviews_count: int = Field(description="Сколько отзывов учтено в рейтинге")
    deals_count: int = Field(description="Сколько откликов клиенты уже приняли")
    is_available: bool = Field(description="Принимает новые заявки")
    distance_km: float | None = Field(
        description="Расстояние от точки поиска в километрах; null без lat/lon"
    )

    @classmethod
    def from_profile(
        cls, profile: ExecutorProfile, *, deals: int = 0, distance_km: float | None = None
    ) -> "PublicExecutorItem":
        return cls(**_public_fields(profile, deals=deals, distance_km=distance_km))


class PublicExecutorCard(PublicExecutorItem):
    description: str | None = Field(description="Описание услуг и парка")

    @classmethod
    def from_profile(
        cls, profile: ExecutorProfile, *, deals: int = 0, distance_km: float | None = None
    ) -> "PublicExecutorCard":
        return cls(
            **_public_fields(profile, deals=deals, distance_km=distance_km),
            description=profile.description,
        )


class ExecutorResponseItem(BaseModel):
    id: int = Field(description="Идентификатор отклика")
    request_id: int = Field(description="Заявка, на которую откликнулись")
    request_status: RequestStatus = Field(description="Текущий статус заявки")
    request_service_type: ServiceType = Field(description="Тип услуги в заявке")
    message: str = Field(description="Сообщение клиенту")
    price_minor: int = Field(description="Предложенная цена в копейках")
    status: ResponseStatus = Field(description="pending, accepted, rejected или withdrawn")
    created_at: datetime = Field(description="Момент отклика")

    @classmethod
    def from_response(cls, response: Response, request: ServiceRequest) -> "ExecutorResponseItem":
        return cls(
            id=response.id,
            request_id=response.request_id,
            request_status=request.status,
            request_service_type=request.service_type,
            message=response.message,
            price_minor=response.price_minor,
            status=response.status,
            created_at=response.created_at,
        )


class ExecutorResponseList(BaseModel):
    items: list[ExecutorResponseItem] = Field(description="Отклики исполнителя, новые первыми")
    total: int = Field(description="Всего откликов")
