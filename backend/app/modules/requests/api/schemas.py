from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

from app.common.enums import (
    SERVICE_TYPE_LABELS,
    URGENCY_LABELS,
    ServiceType,
    UrgencyLevel,
)
from app.common.geo import round_coordinate
from app.modules.requests.enums import (
    DisputeStatus,
    ModerationStatus,
    RequestStatus,
    ResponseStatus,
    UrgencyPaymentStatus,
)
from app.modules.requests.models import Dispute, Response, ServiceRequest

COMMENT_MAX_LENGTH = 2000


class PublicRequestItem(BaseModel):
    id: int = Field(description="Идентификатор заявки")
    service_type: ServiceType = Field(description="Тип услуги: доставка топлива или техпомощь")
    lat: float = Field(description="Широта, округлённая до двух знаков")
    lon: float = Field(description="Долгота, округлённая до двух знаков")
    urgency: UrgencyLevel = Field(description="Срочность заявки")
    status: RequestStatus = Field(description="Статус заявки")
    created_at: datetime = Field(description="Момент создания заявки")
    responses_count: int = Field(description="Сколько откликов уже получено")

    @classmethod
    def from_request(cls, request: ServiceRequest) -> "PublicRequestItem":
        return cls(
            id=request.id,
            service_type=request.service_type,
            lat=round_coordinate(request.lat),
            lon=round_coordinate(request.lon),
            urgency=request.urgency,
            status=request.status,
            created_at=request.created_at,
            responses_count=request.responses_count,
        )


class PublicRequestList(BaseModel):
    items: list[PublicRequestItem] = Field(description="Заявки в выбранной области карты")
    total: int = Field(description="Всего заявок по фильтру")


class CreateRequestPayload(BaseModel):
    service_type: ServiceType = Field(description="Тип услуги: fuel_delivery или tech_help")
    lat: float = Field(ge=-90, le=90, description="Широта точки на карте")
    lon: float = Field(ge=-180, le=180, description="Долгота точки на карте")
    contact_name: str = Field(min_length=2, max_length=128, description="Как к вам обращаться")
    contact_phone: str = Field(
        min_length=5, max_length=32, description="Телефон для связи с исполнителем"
    )
    contact_email: EmailStr | None = Field(
        default=None, description="Почта для уведомлений и доступа к кабинету"
    )
    comment: str | None = Field(
        default=None, max_length=COMMENT_MAX_LENGTH, description="Детали: что случилось, марка авто"
    )
    urgency: UrgencyLevel = Field(
        default=UrgencyLevel.standard, description="Срочность: standard, urgent или critical"
    )


class ClientRequestItem(PublicRequestItem):
    contact_name: str = Field(description="Имя клиента")
    contact_phone: str = Field(description="Телефон клиента")
    contact_email: str | None = Field(description="Почта клиента")
    comment: str | None = Field(description="Комментарий к заявке")
    urgency_amount_minor: int = Field(description="Надбавка за срочность в копейках")
    urgency_payment_status: UrgencyPaymentStatus = Field(
        description="Статус оплаты надбавки: not_required, pending или paid"
    )
    moderation_status: ModerationStatus = Field(description="Решение модератора по заявке")
    moderation_reason: str | None = Field(description="Причина отклонения модератором")
    urgency_rule_version: int | None = Field(description="Версия применённого правила надбавки")

    @classmethod
    def from_request(cls, request: ServiceRequest) -> "ClientRequestItem":
        return cls(
            id=request.id,
            service_type=request.service_type,
            lat=request.lat,
            lon=request.lon,
            urgency=request.urgency,
            status=request.status,
            created_at=request.created_at,
            responses_count=request.responses_count,
            contact_name=request.contact_name,
            contact_phone=request.contact_phone,
            contact_email=request.contact_email,
            comment=request.comment,
            urgency_amount_minor=request.urgency_amount_minor,
            urgency_payment_status=request.urgency_payment_status,
            moderation_status=request.moderation_status,
            moderation_reason=request.moderation_reason,
            urgency_rule_version=request.urgency_rule_version,
        )


class ClientRequestList(BaseModel):
    items: list[ClientRequestItem] = Field(description="Заявки клиента, новые сверху")
    total: int = Field(description="Всего заявок у клиента")


class ExecutorRequestItem(PublicRequestItem):
    contact_name: str = Field(description="Имя клиента")
    contact_phone: str = Field(description="Телефон клиента — только по подписке")
    contact_email: str | None = Field(description="Почта клиента")
    comment: str | None = Field(description="Комментарий клиента")

    @classmethod
    def from_request(cls, request: ServiceRequest) -> "ExecutorRequestItem":
        return cls(
            id=request.id,
            service_type=request.service_type,
            lat=request.lat,
            lon=request.lon,
            urgency=request.urgency,
            status=request.status,
            created_at=request.created_at,
            responses_count=request.responses_count,
            contact_name=request.contact_name,
            contact_phone=request.contact_phone,
            contact_email=request.contact_email,
            comment=request.comment,
        )


class ExecutorRequestList(BaseModel):
    items: list[ExecutorRequestItem] = Field(description="Заявки в пуле для отклика")
    total: int = Field(description="Всего заявок по фильтру")


class ResponseItem(BaseModel):
    id: int = Field(description="Идентификатор отклика")
    request_id: int = Field(description="Заявка, на которую откликнулись")
    executor_user_id: int = Field(description="Пользователь-исполнитель")
    executor_company_name: str = Field(description="Название компании исполнителя")
    executor_phone: str | None = Field(description="Телефон исполнителя из верификации")
    message: str = Field(description="Сообщение клиенту")
    price_minor: int = Field(description="Предложенная цена в копейках")
    status: ResponseStatus = Field(description="pending, accepted, rejected или withdrawn")
    created_at: datetime = Field(description="Момент отклика")

    @classmethod
    def from_response(cls, response: Response) -> "ResponseItem":
        return cls(
            id=response.id,
            request_id=response.request_id,
            executor_user_id=response.executor_user_id,
            executor_company_name=response.executor_company_name,
            executor_phone=response.executor_phone,
            message=response.message,
            price_minor=response.price_minor,
            status=response.status,
            created_at=response.created_at,
        )


class ResponseList(BaseModel):
    items: list[ResponseItem] = Field(description="Отклики по заявке")
    total: int = Field(description="Всего откликов")


class ResponseCreatePayload(BaseModel):
    message: str = Field(
        min_length=1, max_length=COMMENT_MAX_LENGTH, description="Что предлагаете и когда приедете"
    )
    price_minor: int = Field(ge=0, description="Цена услуги в копейках")


class UrgencyCheckoutResponse(BaseModel):
    payment_id: int = Field(description="Идентификатор платежа в нашей системе")
    payment_url: str = Field(description="Ссылка на страницу оплаты надбавки")


class DisputeCreatePayload(BaseModel):
    reason: str = Field(min_length=3, max_length=255, description="Краткая причина спора")
    comment: str | None = Field(
        default=None, max_length=COMMENT_MAX_LENGTH, description="Подробности для модератора"
    )


class DisputeItem(BaseModel):
    id: int = Field(description="Идентификатор спора")
    request_id: int = Field(description="Заявка, по которой открыт спор")
    reason: str = Field(description="Причина спора")
    comment: str | None = Field(description="Комментарий клиента")
    status: DisputeStatus = Field(description="open, in_review, resolved или rejected")
    resolution: str | None = Field(description="Решение модератора")
    created_at: datetime = Field(description="Момент открытия спора")

    @classmethod
    def from_dispute(cls, dispute: Dispute) -> "DisputeItem":
        return cls(
            id=dispute.id,
            request_id=dispute.request_id,
            reason=dispute.reason,
            comment=dispute.comment,
            status=dispute.status,
            resolution=dispute.resolution,
            created_at=dispute.created_at,
        )


class MetaOption(BaseModel):
    value: str = Field(description="Код значения для фильтров и форм")
    label: str = Field(description="Подпись для интерфейса")


class UrgencyOption(MetaOption):
    amount_minor: int = Field(description="Надбавка за срочность в копейках по текущему правилу")


class PublicMeta(BaseModel):
    service_types: list[MetaOption] = Field(description="Типы услуг маркетплейса")
    urgency_levels: list[UrgencyOption] = Field(description="Уровни срочности с надбавкой")
    cities: list[str] = Field(description="Города пилота для подсказок в форме")


def build_meta(cities: list[str], amounts: dict[str, int]) -> PublicMeta:
    return PublicMeta(
        service_types=[
            MetaOption(value=value.value, label=label)
            for value, label in SERVICE_TYPE_LABELS.items()
        ],
        urgency_levels=[
            UrgencyOption(
                value=value.value,
                label=label,
                amount_minor=amounts.get(value.value, 0),
            )
            for value, label in URGENCY_LABELS.items()
        ],
        cities=cities,
    )
