from datetime import datetime

from pydantic import BaseModel, Field

from app.common.enums import ServiceType
from app.modules.executors.enums import VerificationStatus
from app.modules.executors.models import ExecutorProfile


class DocumentPayload(BaseModel):
    kind: str = Field(min_length=1, max_length=64, description="Тип документа: паспорт, СТС, ИНН")
    url: str = Field(min_length=1, max_length=2048, description="Ссылка на загруженный файл")


class ExecutorProfileInput(BaseModel):
    company_name: str = Field(min_length=2, max_length=255, description="Название компании или ИП")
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


class ExecutorProfilePatch(BaseModel):
    company_name: str | None = Field(
        default=None, min_length=2, max_length=255, description="Название компании или ИП"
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


class VerificationPayload(BaseModel):
    phone: str = Field(min_length=5, max_length=32, description="Телефон для связи с клиентом")
    documents: list[DocumentPayload] = Field(
        min_length=1, description="Сканы или ссылки на документы"
    )


class ExecutorProfileView(BaseModel):
    user_id: int = Field(description="Идентификатор пользователя-исполнителя")
    company_name: str = Field(description="Название компании")
    description: str | None = Field(description="Описание")
    service_types: list[ServiceType] = Field(description="Услуги исполнителя")
    base_lat: float = Field(description="Широта базы")
    base_lon: float = Field(description="Долгота базы")
    radius_km: int = Field(description="Радиус выезда в километрах")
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
            description=profile.description,
            service_types=profile.service_type_values,
            base_lat=profile.base_lat,
            base_lon=profile.base_lon,
            radius_km=profile.radius_km,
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
