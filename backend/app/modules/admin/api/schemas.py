from datetime import date as calendar_date
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.common.enums import UrgencyLevel
from app.common.pagination import PagedResponse
from app.modules.billing.enums import PlanInterval
from app.modules.billing.models import Plan, Subscription, UrgencyRule
from app.modules.executors.models import ExecutorProfile
from app.modules.identity.enums import Role
from app.modules.identity.models import User
from app.modules.partners.enums import BannerPlacement, ModerationStatus, PartnerCategory
from app.modules.partners.models import Banner, Partner, PartnerLink
from app.modules.requests.enums import DisputeStatus, RequestStatus
from app.modules.requests.models import Dispute, DisputeEvent, ServiceRequest


class DashboardRequests(BaseModel):
    total: int = Field(description="Заявок создано за период")
    new: int = Field(description="Заявок в статусе new")
    overdue: int = Field(description="Заявок без отклика дольше порога")
    hot: int = Field(description="Срочных и просроченных заявок")


class DashboardResponses(BaseModel):
    total: int = Field(description="Откликов за период")
    accepted: int = Field(description="Принятых откликов за период")


class DashboardSubscriptions(BaseModel):
    active: int = Field(description="Действующих подписок сейчас")
    new: int = Field(description="Подписок оформлено за период")
    payments_minor: int = Field(description="Сумма успешных платежей за период в копейках")


class DashboardPartners(BaseModel):
    clicks: int = Field(description="Переходов по партнёрским ссылкам за период")
    impressions: int = Field(description="Показов рекламных блоков за период")


class DashboardPeriod(BaseModel):
    period_from: calendar_date = Field(alias="from", description="Начало периода")
    to: calendar_date = Field(description="Конец периода")


class DashboardSeriesPoint(BaseModel):
    date: calendar_date = Field(description="День периода")
    requests: int = Field(description="Заявок создано за день")
    responses: int = Field(description="Откликов оставлено за день")
    payments_minor: int = Field(description="Сумма успешных платежей за день в копейках")


class DashboardView(BaseModel):
    period: DashboardPeriod = Field(description="Границы периода выборки")
    requests: DashboardRequests = Field(description="Показатели заявок")
    responses: DashboardResponses = Field(description="Показатели откликов")
    subscriptions: DashboardSubscriptions = Field(description="Показатели подписок и платежей")
    partners: DashboardPartners = Field(description="Показатели партнёрского контура")
    series: list[DashboardSeriesPoint] = Field(
        description="Показатели по дням периода без пропусков"
    )


class AdminRequestItem(BaseModel):
    id: int = Field(description="Идентификатор заявки")
    service_type: str = Field(description="Тип услуги")
    lat: float = Field(description="Широта точки")
    lon: float = Field(description="Долгота точки")
    contact_name: str = Field(description="Имя клиента")
    contact_phone: str = Field(description="Телефон клиента")
    contact_email: str | None = Field(description="Почта клиента")
    comment: str | None = Field(description="Комментарий")
    urgency: UrgencyLevel = Field(description="Срочность")
    urgency_amount_minor: int = Field(description="Надбавка за срочность в копейках")
    status: RequestStatus = Field(description="Статус заявки")
    moderation_status: str = Field(description="Решение модератора")
    moderation_reason: str | None = Field(description="Причина отклонения")
    published_at: datetime | None = Field(description="Момент публикации на карте")
    responses_count: int = Field(description="Число откликов")
    client_user_id: int | None = Field(description="Пользователь-клиент")
    client_email: str | None = Field(description="Почта пользователя-клиента")
    created_at: datetime = Field(description="Момент создания")

    @classmethod
    def from_request(cls, request: ServiceRequest, client_email: str | None) -> "AdminRequestItem":
        return cls(
            id=request.id,
            service_type=request.service_type.value,
            lat=request.lat,
            lon=request.lon,
            contact_name=request.contact_name,
            contact_phone=request.contact_phone,
            contact_email=request.contact_email,
            comment=request.comment,
            urgency=request.urgency,
            urgency_amount_minor=request.urgency_amount_minor,
            status=request.status,
            moderation_status=request.moderation_status.value,
            moderation_reason=request.moderation_reason,
            published_at=request.published_at,
            responses_count=request.responses_count,
            client_user_id=request.client_user_id,
            client_email=client_email,
            created_at=request.created_at,
        )


class AdminRequestList(PagedResponse[AdminRequestItem]):
    pass


class AdminRequestUpdate(BaseModel):
    status: RequestStatus | None = Field(default=None, description="Новый статус заявки")
    urgency: UrgencyLevel | None = Field(default=None, description="Новая срочность")
    comment: str | None = Field(default=None, max_length=2000, description="Комментарий")
    contact_name: str | None = Field(default=None, max_length=128, description="Имя клиента")
    contact_phone: str | None = Field(default=None, max_length=32, description="Телефон клиента")


class ModerationPayload(BaseModel):
    decision: Literal["approve", "reject"] = Field(description="Решение модератора")
    reason: str | None = Field(
        default=None, max_length=500, description="Причина отклонения, обязательна для reject"
    )


class AdminUserItem(BaseModel):
    id: int = Field(description="Идентификатор пользователя")
    email: str = Field(description="Почта")
    roles: list[Role] = Field(description="Роли пользователя")
    is_active: bool = Field(description="Аккаунт не заблокирован")
    is_verified: bool = Field(description="Почта подтверждена")
    created_at: datetime = Field(description="Дата регистрации")
    executor_verified: bool | None = Field(
        description="Верификация исполнителя; null — профиля нет"
    )
    subscription_status: str | None = Field(description="Статус подписки; null — подписок не было")
    requests_count: int = Field(description="Сколько заявок создал клиент")

    @classmethod
    def from_user(
        cls,
        user: User,
        *,
        executor_verified: bool | None,
        subscription_status: str | None,
        requests_count: int,
    ) -> "AdminUserItem":
        return cls(
            id=user.id,
            email=user.email,
            roles=[item.role for item in user.roles],
            is_active=user.is_active,
            is_verified=user.email_verified_at is not None,
            created_at=user.created_at,
            executor_verified=executor_verified,
            subscription_status=subscription_status,
            requests_count=requests_count,
        )


class AdminUserList(PagedResponse[AdminUserItem]):
    pass


class AdminUserUpdate(BaseModel):
    is_active: bool | None = Field(default=None, description="Заблокировать или разблокировать")
    roles: list[Role] | None = Field(default=None, description="Новый полный набор ролей")


class AdminPlanItem(BaseModel):
    id: int = Field(description="Идентификатор тарифа")
    code: str = Field(description="Код тарифа")
    name: str = Field(description="Название")
    description: str | None = Field(description="Описание тарифа для каталога")
    price_minor: int = Field(description="Цена в копейках")
    currency: str = Field(description="Валюта")
    interval: PlanInterval = Field(description="Период списания")
    features: list[str] = Field(description="Состав тарифа")
    is_active: bool = Field(description="Тариф в продаже")

    @classmethod
    def from_plan(cls, plan: Plan) -> "AdminPlanItem":
        return cls(
            id=plan.id,
            code=plan.code,
            name=plan.name,
            description=plan.description,
            price_minor=plan.price_minor,
            currency=plan.currency,
            interval=plan.interval,
            features=list(plan.features),
            is_active=plan.is_active,
        )


class AdminPlanList(BaseModel):
    items: list[AdminPlanItem] = Field(description="Все тарифы, включая архивные")


class AdminPlanCreate(BaseModel):
    code: str = Field(
        min_length=2,
        max_length=64,
        pattern=r"^[a-z0-9][a-z0-9_-]*$",
        description="Код тарифа: латиница в нижнем регистре, цифры, дефис",
    )
    name: str = Field(min_length=2, max_length=128, description="Название тарифа")
    description: str | None = Field(
        default=None, max_length=2000, description="Описание тарифа для каталога"
    )
    price_minor: int = Field(ge=0, description="Цена в копейках")
    interval: PlanInterval = Field(default=PlanInterval.month, description="Период списания")
    features: list[str] = Field(default_factory=list, description="Что входит в тариф")
    is_active: bool = Field(default=True, description="Сразу показывать в каталоге")


class AdminPlanUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=128, description="Название")
    description: str | None = Field(default=None, max_length=2000, description="Описание тарифа")
    price_minor: int | None = Field(default=None, ge=0, description="Цена в копейках")
    interval: PlanInterval | None = Field(default=None, description="Период списания")
    features: list[str] | None = Field(default=None, description="Состав тарифа")
    is_active: bool | None = Field(default=None, description="В продаже")


class AdminPartnerLinkInput(BaseModel):
    title: str = Field(min_length=1, max_length=255, description="Текст ссылки")
    target_url: str = Field(min_length=4, max_length=2048, description="Целевой адрес")
    is_active: bool = Field(default=True, description="Ссылка активна")
    valid_from: datetime | None = Field(default=None, description="Начало показа")
    valid_to: datetime | None = Field(default=None, description="Конец показа")


class AdminPartnerLinkItem(BaseModel):
    id: int = Field(description="Идентификатор ссылки")
    title: str = Field(description="Текст ссылки")
    target_url: str = Field(description="Целевой адрес")
    clicks: int = Field(description="Сколько переходов по ссылке учтено")
    is_active: bool = Field(description="Ссылка активна")
    valid_from: datetime | None = Field(description="Начало показа")
    valid_to: datetime | None = Field(description="Конец показа")

    @classmethod
    def from_link(cls, link: PartnerLink, clicks: int) -> "AdminPartnerLinkItem":
        return cls(
            id=link.id,
            title=link.title,
            target_url=link.target_url,
            clicks=clicks,
            is_active=link.is_active,
            valid_from=link.valid_from,
            valid_to=link.valid_to,
        )


class AdminPartnerItem(BaseModel):
    id: int = Field(description="Идентификатор партнёра")
    slug: str = Field(description="Адрес карточки")
    name: str = Field(description="Название")
    category: PartnerCategory = Field(description="Категория")
    description: str | None = Field(description="Описание")
    address: str = Field(description="Адрес")
    lat: float = Field(description="Широта")
    lon: float = Field(description="Долгота")
    phone: str | None = Field(description="Телефон")
    website_url: str | None = Field(description="Сайт")
    logo_url: str | None = Field(description="Логотип")
    is_ad: bool = Field(description="Рекламное размещение")
    is_active: bool = Field(description="Карточка включена")
    moderation_status: ModerationStatus = Field(description="Решение модератора")
    links: list[AdminPartnerLinkItem] = Field(description="Партнёрские ссылки")

    @classmethod
    def from_partner(cls, partner: Partner, clicks: dict[int, int]) -> "AdminPartnerItem":
        return cls(
            id=partner.id,
            slug=partner.slug,
            name=partner.name,
            category=partner.category,
            description=partner.description,
            address=partner.address,
            lat=partner.lat,
            lon=partner.lon,
            phone=partner.phone,
            website_url=partner.website_url,
            logo_url=partner.logo_url,
            is_ad=partner.is_ad,
            is_active=partner.is_active,
            moderation_status=partner.moderation_status,
            links=[
                AdminPartnerLinkItem.from_link(link, clicks.get(link.id, 0))
                for link in partner.links
            ],
        )


class AdminPartnerList(PagedResponse[AdminPartnerItem]):
    pass


class AdminPartnerCreate(BaseModel):
    slug: str = Field(min_length=2, max_length=128, description="Латиница, цифры и дефисы")
    name: str = Field(min_length=2, max_length=255, description="Название")
    category: PartnerCategory = Field(description="Категория карточки")
    description: str | None = Field(default=None, max_length=4000, description="Описание")
    address: str = Field(min_length=3, max_length=500, description="Адрес")
    lat: float = Field(ge=-90, le=90, description="Широта")
    lon: float = Field(ge=-180, le=180, description="Долгота")
    phone: str | None = Field(default=None, max_length=32, description="Телефон")
    website_url: str | None = Field(default=None, max_length=2048, description="Сайт")
    logo_url: str | None = Field(default=None, max_length=2048, description="Логотип")
    is_ad: bool = Field(default=True, description="Рекламное размещение")
    is_active: bool = Field(default=True, description="Карточка включена")
    moderation_status: ModerationStatus = Field(
        default=ModerationStatus.pending, description="Решение модератора"
    )
    links: list[AdminPartnerLinkInput] = Field(
        default_factory=list, description="Партнёрские ссылки"
    )


class AdminPartnerUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255, description="Название")
    category: PartnerCategory | None = Field(default=None, description="Категория")
    description: str | None = Field(default=None, max_length=4000, description="Описание")
    address: str | None = Field(default=None, min_length=3, max_length=500, description="Адрес")
    lat: float | None = Field(default=None, ge=-90, le=90, description="Широта")
    lon: float | None = Field(default=None, ge=-180, le=180, description="Долгота")
    phone: str | None = Field(default=None, max_length=32, description="Телефон")
    website_url: str | None = Field(default=None, max_length=2048, description="Сайт")
    logo_url: str | None = Field(default=None, max_length=2048, description="Логотип")
    is_ad: bool | None = Field(default=None, description="Рекламное размещение")
    is_active: bool | None = Field(default=None, description="Карточка включена")
    moderation_status: ModerationStatus | None = Field(
        default=None, description="Решение модератора"
    )
    links: list[AdminPartnerLinkInput] | None = Field(
        default=None, description="Полная замена набора партнёрских ссылок"
    )


class AdminBannerItem(BaseModel):
    id: int = Field(description="Идентификатор баннера")
    placement: BannerPlacement = Field(description="Размещение")
    title: str = Field(description="Заголовок")
    image_url: str = Field(description="Картинка")
    target_url: str = Field(description="Куда ведёт")
    is_active: bool = Field(description="Баннер включён")
    valid_from: datetime | None = Field(description="Начало показа")
    valid_to: datetime | None = Field(description="Конец показа")

    @classmethod
    def from_banner(cls, banner: Banner) -> "AdminBannerItem":
        return cls(
            id=banner.id,
            placement=banner.placement,
            title=banner.title,
            image_url=banner.image_url,
            target_url=banner.target_url,
            is_active=banner.is_active,
            valid_from=banner.valid_from,
            valid_to=banner.valid_to,
        )


class AdminBannerList(PagedResponse[AdminBannerItem]):
    pass


class AdminBannerCreate(BaseModel):
    placement: BannerPlacement = Field(description="Где показывать баннер")
    title: str = Field(min_length=1, max_length=255, description="Заголовок")
    image_url: str = Field(min_length=4, max_length=2048, description="Картинка")
    target_url: str = Field(min_length=4, max_length=2048, description="Целевой адрес")
    is_active: bool = Field(default=True, description="Баннер включён")
    valid_from: datetime | None = Field(default=None, description="Начало показа")
    valid_to: datetime | None = Field(default=None, description="Конец показа")


class AdminBannerUpdate(BaseModel):
    placement: BannerPlacement | None = Field(default=None, description="Размещение")
    title: str | None = Field(default=None, min_length=1, max_length=255, description="Заголовок")
    image_url: str | None = Field(
        default=None, min_length=4, max_length=2048, description="Картинка"
    )
    target_url: str | None = Field(
        default=None, min_length=4, max_length=2048, description="Целевой адрес"
    )
    is_active: bool | None = Field(default=None, description="Баннер включён")
    valid_from: datetime | None = Field(default=None, description="Начало показа")
    valid_to: datetime | None = Field(default=None, description="Конец показа")


class UrgencyRuleItem(BaseModel):
    id: int = Field(description="Идентификатор версии правила")
    version: int = Field(description="Номер версии, растёт с каждой правкой")
    amounts: dict[str, int] = Field(description="Надбавка в копейках по уровням срочности")
    valid_from: datetime = Field(description="Начало действия версии")
    valid_to: datetime | None = Field(description="Конец действия версии")
    is_active: bool = Field(description="Версия действует")

    @classmethod
    def from_rule(cls, rule: UrgencyRule) -> "UrgencyRuleItem":
        return cls(
            id=rule.id,
            version=rule.version,
            amounts=dict(rule.amounts),
            valid_from=rule.valid_from,
            valid_to=rule.valid_to,
            is_active=rule.is_active,
        )


class UrgencyRuleList(BaseModel):
    items: list[UrgencyRuleItem] = Field(description="Версии правила, новые сверху")


class UrgencyRuleCreate(BaseModel):
    amounts: dict[UrgencyLevel, int] = Field(
        description="Надбавка в копейках по уровням urgent и critical; standard всегда 0"
    )


class DisputeEventItem(BaseModel):
    action: str = Field(description="Действие по спору")
    comment: str | None = Field(description="Комментарий")
    actor_user_id: int | None = Field(description="Кто выполнил действие")
    created_at: datetime = Field(description="Момент действия")

    @classmethod
    def from_event(cls, event: DisputeEvent) -> "DisputeEventItem":
        return cls(
            action=event.action,
            comment=event.comment,
            actor_user_id=event.actor_user_id,
            created_at=event.created_at,
        )


class AdminDisputeItem(BaseModel):
    id: int = Field(description="Идентификатор спора")
    request_id: int = Field(description="Заявка")
    opened_by_user_id: int = Field(description="Кто открыл спор")
    reason: str = Field(description="Причина")
    comment: str | None = Field(description="Комментарий")
    status: DisputeStatus = Field(description="Статус спора")
    resolution: str | None = Field(description="Решение")
    created_at: datetime = Field(description="Момент открытия")
    events: list[DisputeEventItem] = Field(description="История действий")

    @classmethod
    def from_dispute(cls, dispute: Dispute, events: list[DisputeEvent]) -> "AdminDisputeItem":
        return cls(
            id=dispute.id,
            request_id=dispute.request_id,
            opened_by_user_id=dispute.opened_by_user_id,
            reason=dispute.reason,
            comment=dispute.comment,
            status=dispute.status,
            resolution=dispute.resolution,
            created_at=dispute.created_at,
            events=[DisputeEventItem.from_event(event) for event in events],
        )


class AdminDisputeList(BaseModel):
    items: list[AdminDisputeItem] = Field(description="Все споры, новые сверху")


class AdminDisputeUpdate(BaseModel):
    status: DisputeStatus | None = Field(default=None, description="Новый статус спора")
    resolution: str | None = Field(default=None, max_length=4000, description="Решение модератора")


class VerifyExecutorPayload(BaseModel):
    approved: bool = Field(description="true — одобрить, false — отклонить")
    reason: str | None = Field(
        default=None, max_length=500, description="Причина отказа, обязательна для false"
    )


class AdminExecutorProfileUpdate(BaseModel):
    city: str | None = Field(default=None, max_length=128, description="Город базы")
    description: str | None = Field(default=None, max_length=2000, description="Описание услуг")
    is_available: bool | None = Field(
        default=None, description="Показывать исполнителя в каталоге"
    )
    rating: float | None = Field(
        default=None, ge=0, le=5, description="Рейтинг от 0 до 5 для каталога"
    )
    reviews_count: int | None = Field(
        default=None, ge=0, description="Сколько отзывов учтено в рейтинге"
    )


class ExecutorVerificationResult(BaseModel):
    user_id: int = Field(description="Идентификатор исполнителя")
    verification_status: str = Field(description="Итоговый статус верификации")
    reason: str | None = Field(description="Причина отказа")
    verified_at: datetime | None = Field(description="Момент одобрения")

    @classmethod
    def from_profile(cls, profile: ExecutorProfile) -> "ExecutorVerificationResult":
        return cls(
            user_id=profile.user_id,
            verification_status=profile.verification_status.value,
            reason=profile.verification_reason,
            verified_at=profile.verified_at,
        )


class ManualSubscriptionPayload(BaseModel):
    user_id: int = Field(description="Пользователь-исполнитель")
    plan_code: str = Field(min_length=2, max_length=64, description="Код тарифа")
    months: int = Field(ge=1, le=36, description="Срок активации в месяцах")


class ManualSubscriptionResult(BaseModel):
    user_id: int = Field(description="Исполнитель")
    plan_code: str = Field(description="Код тарифа")
    status: str = Field(description="Статус подписки")
    started_at: datetime = Field(description="Начало периода")
    expires_at: datetime = Field(description="Окончание периода")

    @classmethod
    def from_subscription(
        cls, subscription: Subscription, plan_code: str
    ) -> "ManualSubscriptionResult":
        return cls(
            user_id=subscription.user_id,
            plan_code=plan_code,
            status=subscription.status.value,
            started_at=subscription.started_at,
            expires_at=subscription.current_period_ends_at,
        )
