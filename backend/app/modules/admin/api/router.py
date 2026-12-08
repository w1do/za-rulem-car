from datetime import date, datetime, timedelta
from typing import Annotated
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Path, Query, status

from app.common.dates import local_day_bounds
from app.common.db import SessionDep
from app.common.deps import AdminUser, ClientIp, MailerDep, SettingsDep
from app.common.enums import ServiceType
from app.common.errors import ValidationFailedError, error_responses
from app.common.pagination import PageParamsDep
from app.modules.admin.api.schemas import (
    AdminBannerCreate,
    AdminBannerItem,
    AdminBannerList,
    AdminBannerUpdate,
    AdminDisputeItem,
    AdminDisputeList,
    AdminDisputeUpdate,
    AdminExecutorProfileUpdate,
    AdminPartnerCreate,
    AdminPartnerItem,
    AdminPartnerLinkInput,
    AdminPartnerList,
    AdminPartnerUpdate,
    AdminPlanCreate,
    AdminPlanItem,
    AdminPlanList,
    AdminPlanUpdate,
    AdminRequestItem,
    AdminRequestList,
    AdminRequestUpdate,
    AdminUserItem,
    AdminUserList,
    AdminUserUpdate,
    DashboardPartners,
    DashboardPeriod,
    DashboardRequests,
    DashboardResponses,
    DashboardSeriesPoint,
    DashboardSubscriptions,
    DashboardView,
    ExecutorVerificationResult,
    ManualSubscriptionPayload,
    ManualSubscriptionResult,
    ModerationPayload,
    UrgencyRuleCreate,
    UrgencyRuleItem,
    UrgencyRuleList,
    VerifyExecutorPayload,
)
from app.modules.billing.service import plans as plans_service
from app.modules.billing.service import stats as billing_stats
from app.modules.billing.service import subscriptions as subscriptions_service
from app.modules.billing.service import urgency as urgency_service
from app.modules.billing.service.plans import PlanInput, PlanPatch
from app.modules.executors.api.schemas import ExecutorProfileView
from app.modules.executors.enums import VerificationStatus
from app.modules.executors.service import profiles as profiles_service
from app.modules.executors.service.profiles import AdminProfilePatch
from app.modules.identity.enums import Role
from app.modules.identity.models import User
from app.modules.identity.service import users as users_service
from app.modules.partners.enums import ModerationStatus, PartnerCategory
from app.modules.partners.service import ads as ads_service
from app.modules.partners.service import partners as partners_service
from app.modules.partners.service.ads import BannerInput, BannerPatch
from app.modules.partners.service.partners import LinkInput, PartnerInput, PartnerPatch
from app.modules.requests.enums import RequestStatus
from app.modules.requests.service import admin as requests_admin
from app.modules.requests.service import disputes as disputes_service
from app.modules.requests.service import stats as requests_stats
from app.modules.requests.service.disputes import DisputeUpdate

RequestId = Annotated[int, Path(description="Идентификатор заявки")]
UserId = Annotated[int, Path(description="Идентификатор пользователя")]
DisputeId = Annotated[int, Path(description="Идентификатор спора")]
ExecutorUserId = Annotated[int, Path(description="Идентификатор пользователя-исполнителя")]
PlanId = Annotated[int, Path(description="Идентификатор тарифа")]
PartnerId = Annotated[int, Path(description="Идентификатор партнёра")]
BannerId = Annotated[int, Path(description="Идентификатор баннера")]

router = APIRouter(prefix="/admin", tags=["Админка"])

DEFAULT_DASHBOARD_DAYS = 30


@router.get(
    "/dashboard",
    response_model=DashboardView,
    summary="Дашборд маркетплейса",
    description=(
        "Сводка за период: заявки, отклики, подписки и платежи, партнёрские показы "
        "и переходы. Период по умолчанию — последние 30 дней."
    ),
    responses=error_responses(401, 403, 422),
)
async def dashboard(
    session: SessionDep,
    _: AdminUser,
    settings: SettingsDep,
    period_from: date | None = Query(
        default=None, alias="from", description="Начало периода, YYYY-MM-DD"
    ),
    period_to: date | None = Query(
        default=None, alias="to", description="Конец периода, YYYY-MM-DD"
    ),
) -> DashboardView:
    zone = ZoneInfo(settings.timezone)
    today = datetime.now(zone).date()
    end_date = period_to or today
    start_date = period_from or today - timedelta(days=DEFAULT_DASHBOARD_DAYS - 1)
    if start_date > end_date:
        raise ValidationFailedError(
            details=[{"field": "from", "message": "Начало периода позже конца"}]
        )
    start, end = local_day_bounds(zone, start_date, end_date)
    requests = await requests_stats.stats(
        session, start, end, requests_admin.deadline_from(settings)
    )
    subscriptions = await billing_stats.stats(session, start, end)
    ads = await ads_service.stats(session, start, end)
    return DashboardView(
        period=DashboardPeriod.model_validate({"from": start_date, "to": end_date}),
        requests=DashboardRequests(
            total=requests.total,
            new=requests.new,
            overdue=requests.overdue,
            hot=requests.hot,
        ),
        responses=DashboardResponses(
            total=requests.responses_total, accepted=requests.responses_accepted
        ),
        subscriptions=DashboardSubscriptions(
            active=subscriptions.active,
            new=subscriptions.new,
            payments_minor=subscriptions.payments_minor,
        ),
        partners=DashboardPartners(clicks=ads.clicks, impressions=ads.impressions),
        series=await _dashboard_series(
            session, start, end, start_date, end_date, settings.timezone
        ),
    )


@router.get(
    "/requests",
    response_model=AdminRequestList,
    summary="Заявки маркетплейса",
    description=(
        "Постраничный список заявок с поиском по контакту, фильтрами по услуге, статусу "
        "и горячими заявками (срочные и без отклика дольше порога). "
        "sort: created_at, updated_at, status, urgency; минус — по убыванию."
    ),
    responses=error_responses(401, 403, 422),
)
async def list_requests(
    session: SessionDep,
    _: AdminUser,
    settings: SettingsDep,
    params: PageParamsDep,
    q: str | None = Query(default=None, description="Поиск по имени, телефону или почте"),
    service_type: ServiceType | None = Query(default=None, description="Тип услуги"),
    request_status: RequestStatus | None = Query(
        default=None, alias="status", description="Статус заявки"
    ),
    hot: bool = Query(default=False, description="Только горячие заявки"),
    sort: str = Query(default="-created_at", description="Сортировка по полю, минус — убывание"),
) -> AdminRequestList:
    items, total = await requests_admin.list_admin(
        session,
        settings,
        q=q,
        service_type=service_type,
        status=request_status,
        hot=hot,
        sort=sort,
        params=params,
    )
    emails = await users_service.emails_by_ids(
        session, [item.client_user_id for item in items if item.client_user_id is not None]
    )
    return AdminRequestList(
        items=[
            AdminRequestItem.from_request(item, emails.get(item.client_user_id or 0))
            for item in items
        ],
        total=total,
        page=params.page,
        per_page=params.per_page,
    )


@router.patch(
    "/requests/{request_id}",
    response_model=AdminRequestItem,
    summary="Изменить заявку",
    description="Меняет статус, срочность, контакт или комментарий и пишет запись в аудит.",
    responses=error_responses(401, 403, 404, 422),
)
async def update_request(
    request_id: RequestId,
    payload: AdminRequestUpdate,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> AdminRequestItem:
    request = await requests_admin.update(
        session,
        admin,
        request_id,
        requests_admin.AdminRequestPatch(
            status=payload.status,
            urgency=payload.urgency,
            comment=payload.comment,
            contact_name=payload.contact_name,
            contact_phone=payload.contact_phone,
        ),
        ip,
    )
    client_email = None
    if request.client_user_id is not None:
        emails = await users_service.emails_by_ids(session, [request.client_user_id])
        client_email = emails.get(request.client_user_id)
    return AdminRequestItem.from_request(request, client_email)


@router.post(
    "/requests/{request_id}/moderate",
    response_model=AdminRequestItem,
    summary="Модерация заявки",
    description=(
        "Одобряет заявку или отклоняет её с причиной. Отклонённая заявка снимается с карты, "
        "клиент получает письмо с причиной, действие попадает в аудит."
    ),
    responses=error_responses(401, 403, 404, 409, 422),
)
async def moderate_request(
    request_id: RequestId,
    payload: ModerationPayload,
    session: SessionDep,
    admin: AdminUser,
    mailer: MailerDep,
    ip: ClientIp,
) -> AdminRequestItem:
    request = await requests_admin.moderate(
        session,
        admin,
        request_id,
        approved=payload.decision == "approve",
        reason=payload.reason,
        mailer=mailer,
        ip=ip,
    )
    client_email = None
    if request.client_user_id is not None:
        emails = await users_service.emails_by_ids(session, [request.client_user_id])
        client_email = emails.get(request.client_user_id)
    return AdminRequestItem.from_request(request, client_email)


@router.get(
    "/users",
    response_model=AdminUserList,
    summary="Пользователи",
    description="Постраничный список пользователей с поиском по почте и фильтром по роли.",
    responses=error_responses(401, 403),
)
async def list_users(
    session: SessionDep,
    _: AdminUser,
    params: PageParamsDep,
    q: str | None = Query(default=None, description="Часть адреса почты"),
    role: Role | None = Query(default=None, description="Роль пользователя"),
) -> AdminUserList:
    items, total = await users_service.search(session, q, role, params)
    return AdminUserList(
        items=await _admin_user_items(session, items),
        total=total,
        page=params.page,
        per_page=params.per_page,
    )


@router.patch(
    "/users/{user_id}",
    response_model=AdminUserItem,
    summary="Изменить пользователя",
    description="Меняет блокировку и набор ролей, действие фиксируется в аудите.",
    responses=error_responses(401, 403, 404, 422),
)
async def update_user(
    user_id: UserId,
    payload: AdminUserUpdate,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> AdminUserItem:
    user = await users_service.update_by_admin(
        session, admin, user_id, is_active=payload.is_active, roles=payload.roles, ip=ip
    )
    return (await _admin_user_items(session, [user]))[0]


@router.get(
    "/plans",
    response_model=AdminPlanList,
    summary="Тарифы подписки",
    description="Все тарифы, включая снятые с продажи.",
    responses=error_responses(401, 403),
)
async def list_plans(session: SessionDep, _: AdminUser) -> AdminPlanList:
    plans = await plans_service.list_all(session)
    return AdminPlanList(items=[AdminPlanItem.from_plan(plan) for plan in plans])


@router.post(
    "/plans",
    response_model=AdminPlanItem,
    status_code=status.HTTP_201_CREATED,
    summary="Создать тариф",
    description="Заводит тариф подписки; код должен быть уникальным. Действие пишется в аудит.",
    responses=error_responses(401, 403, 409, 422),
)
async def create_plan(
    payload: AdminPlanCreate,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> AdminPlanItem:
    plan = await plans_service.create(
        session,
        admin,
        PlanInput(
            code=payload.code,
            name=payload.name,
            description=payload.description,
            price_minor=payload.price_minor,
            interval=payload.interval,
            features=payload.features,
            is_active=payload.is_active,
        ),
        ip,
    )
    return AdminPlanItem.from_plan(plan)


@router.patch(
    "/plans/{plan_id}",
    response_model=AdminPlanItem,
    summary="Изменить тариф",
    description=(
        "Меняет описание, цену, период, состав или доступность тарифа. "
        "Уже оформленные подписки продолжают действовать."
    ),
    responses=error_responses(401, 403, 404, 422),
)
async def update_plan(
    plan_id: PlanId,
    payload: AdminPlanUpdate,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> AdminPlanItem:
    plan = await plans_service.update(
        session,
        admin,
        plan_id,
        PlanPatch(
            name=payload.name,
            description=payload.description,
            price_minor=payload.price_minor,
            interval=payload.interval,
            features=payload.features,
            is_active=payload.is_active,
        ),
        ip,
    )
    return AdminPlanItem.from_plan(plan)


@router.get(
    "/partners",
    response_model=AdminPartnerList,
    summary="Партнёры",
    description="Постраничный список партнёров с поиском и фильтрами по категории и модерации.",
    responses=error_responses(401, 403, 422),
)
async def list_partners(
    session: SessionDep,
    _: AdminUser,
    params: PageParamsDep,
    q: str | None = Query(default=None, description="Поиск по названию, slug или адресу"),
    category: PartnerCategory | None = Query(default=None, description="Категория партнёра"),
    moderation_status: ModerationStatus | None = Query(
        default=None, description="Статус модерации"
    ),
) -> AdminPartnerList:
    items, total = await partners_service.list_admin(
        session,
        q=q,
        category=category,
        moderation_status=moderation_status,
        params=params,
    )
    clicks = await partners_service.click_counts(
        session, [link for partner in items for link in partner.links]
    )
    return AdminPartnerList(
        items=[AdminPartnerItem.from_partner(item, clicks) for item in items],
        total=total,
        page=params.page,
        per_page=params.per_page,
    )


@router.post(
    "/partners",
    response_model=AdminPartnerItem,
    status_code=status.HTTP_201_CREATED,
    summary="Создать партнёра",
    description=(
        "Заводит карточку партнёра с полным набором полей и партнёрскими ссылками. "
        "Карточка появляется на сайте только после модерации (approved)."
    ),
    responses=error_responses(401, 403, 409, 422),
)
async def create_partner(
    payload: AdminPartnerCreate,
    session: SessionDep,
    admin: AdminUser,
    settings: SettingsDep,
    ip: ClientIp,
) -> AdminPartnerItem:
    partner = await partners_service.create(
        session,
        admin,
        settings,
        PartnerInput(
            slug=payload.slug,
            name=payload.name,
            category=payload.category,
            description=payload.description,
            address=payload.address,
            lat=payload.lat,
            lon=payload.lon,
            phone=payload.phone,
            website_url=payload.website_url,
            logo_url=payload.logo_url,
            is_ad=payload.is_ad,
            is_active=payload.is_active,
            moderation_status=payload.moderation_status,
            links=[_link_input(item) for item in payload.links],
        ),
        ip,
    )
    clicks = await partners_service.click_counts(session, partner.links)
    return AdminPartnerItem.from_partner(partner, clicks)


@router.patch(
    "/partners/{partner_id}",
    response_model=AdminPartnerItem,
    summary="Изменить партнёра",
    description=(
        "Обновляет карточку партнёра, статус модерации и набор партнёрских ссылок. "
        "Переданный links полностью заменяет прежние ссылки, is_active снимает карточку с сайта."
    ),
    responses=error_responses(401, 403, 404, 422),
)
async def update_partner(
    partner_id: PartnerId,
    payload: AdminPartnerUpdate,
    session: SessionDep,
    admin: AdminUser,
    settings: SettingsDep,
    ip: ClientIp,
) -> AdminPartnerItem:
    partner = await partners_service.update(
        session,
        admin,
        settings,
        partner_id,
        PartnerPatch(
            name=payload.name,
            category=payload.category,
            description=payload.description,
            address=payload.address,
            lat=payload.lat,
            lon=payload.lon,
            phone=payload.phone,
            website_url=payload.website_url,
            logo_url=payload.logo_url,
            is_ad=payload.is_ad,
            is_active=payload.is_active,
            moderation_status=payload.moderation_status,
            links=(
                [_link_input(item) for item in payload.links] if payload.links is not None else None
            ),
        ),
        ip,
    )
    clicks = await partners_service.click_counts(session, partner.links)
    return AdminPartnerItem.from_partner(partner, clicks)


@router.get(
    "/banners",
    response_model=AdminBannerList,
    summary="Баннеры",
    description="Постраничный список баннеров всех размещений.",
    responses=error_responses(401, 403),
)
async def list_banners(session: SessionDep, _: AdminUser, params: PageParamsDep) -> AdminBannerList:
    items, total = await ads_service.list_banners_admin(session, params)
    return AdminBannerList(
        items=[AdminBannerItem.from_banner(item) for item in items],
        total=total,
        page=params.page,
        per_page=params.per_page,
    )


@router.post(
    "/banners",
    response_model=AdminBannerItem,
    status_code=status.HTTP_201_CREATED,
    summary="Создать баннер",
    description="Заводит баннер размещения с периодом показа; действие пишется в аудит.",
    responses=error_responses(401, 403, 422),
)
async def create_banner(
    payload: AdminBannerCreate,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> AdminBannerItem:
    banner = await ads_service.create_banner(
        session,
        admin,
        BannerInput(
            placement=payload.placement,
            title=payload.title,
            image_url=payload.image_url,
            target_url=payload.target_url,
            is_active=payload.is_active,
            valid_from=payload.valid_from,
            valid_to=payload.valid_to,
        ),
        ip,
    )
    return AdminBannerItem.from_banner(banner)


@router.patch(
    "/banners/{banner_id}",
    response_model=AdminBannerItem,
    summary="Изменить баннер",
    description="Меняет содержимое, период показа или активность баннера.",
    responses=error_responses(401, 403, 404, 422),
)
async def update_banner(
    banner_id: BannerId,
    payload: AdminBannerUpdate,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> AdminBannerItem:
    banner = await ads_service.update_banner(
        session,
        admin,
        banner_id,
        BannerPatch(
            placement=payload.placement,
            title=payload.title,
            image_url=payload.image_url,
            target_url=payload.target_url,
            is_active=payload.is_active,
            valid_from=payload.valid_from,
            valid_to=payload.valid_to,
        ),
        ip,
    )
    return AdminBannerItem.from_banner(banner)


@router.get(
    "/urgency-rules",
    response_model=UrgencyRuleList,
    summary="Правила надбавки за срочность",
    description="Все версии правила: действующая и закрытые. История не переписывается.",
    responses=error_responses(401, 403),
)
async def list_urgency_rules(session: SessionDep, _: AdminUser) -> UrgencyRuleList:
    rules = await urgency_service.list_rules(session)
    return UrgencyRuleList(items=[UrgencyRuleItem.from_rule(rule) for rule in rules])


@router.post(
    "/urgency-rules",
    response_model=UrgencyRuleItem,
    status_code=status.HTTP_201_CREATED,
    summary="Новая версия правила надбавки",
    description=(
        "Создаёт новую версию правила и закрывает предыдущую (valid_to). "
        "Заявки, созданные раньше, сохраняют снимок прежней суммы."
    ),
    responses=error_responses(401, 403, 422),
)
async def create_urgency_rule(
    payload: UrgencyRuleCreate,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> UrgencyRuleItem:
    rule = await urgency_service.create_rule(
        session, admin, {level.value: amount for level, amount in payload.amounts.items()}, ip
    )
    return UrgencyRuleItem.from_rule(rule)


@router.get(
    "/disputes",
    response_model=AdminDisputeList,
    summary="Споры и жалобы",
    description="Все обращения с историей действий по каждому спору.",
    responses=error_responses(401, 403),
)
async def list_disputes(session: SessionDep, _: AdminUser) -> AdminDisputeList:
    disputes, events = await disputes_service.list_with_events(session)
    return AdminDisputeList(
        items=[
            AdminDisputeItem.from_dispute(dispute, events.get(dispute.id, []))
            for dispute in disputes
        ]
    )


@router.patch(
    "/disputes/{dispute_id}",
    response_model=AdminDisputeItem,
    summary="Обработать спор",
    description=("Меняет статус и решение по спору, добавляет запись в историю и пишет аудит."),
    responses=error_responses(401, 403, 404, 422),
)
async def update_dispute(
    dispute_id: DisputeId,
    payload: AdminDisputeUpdate,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> AdminDisputeItem:
    dispute = await disputes_service.update_by_admin(
        session,
        admin,
        dispute_id,
        DisputeUpdate(status=payload.status, resolution=payload.resolution),
        ip,
    )
    _, events = await disputes_service.list_with_events(session)
    return AdminDisputeItem.from_dispute(dispute, events.get(dispute.id, []))


@router.post(
    "/executors/{executor_user_id}/verify",
    response_model=ExecutorVerificationResult,
    summary="Верификация исполнителя",
    description=(
        "Одобряет или отклоняет верификацию исполнителя с указанием причины. "
        "До одобрения исполнитель не видит полные заявки и не может откликаться."
    ),
    responses=error_responses(401, 403, 404, 422),
)
async def verify_executor(
    executor_user_id: ExecutorUserId,
    payload: VerifyExecutorPayload,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> ExecutorVerificationResult:
    profile = await profiles_service.review_verification(
        session,
        admin,
        executor_user_id,
        payload.approved,
        payload.reason,
        ip,
    )
    return ExecutorVerificationResult.from_profile(profile)


@router.patch(
    "/executors/{executor_user_id}/profile",
    response_model=ExecutorProfileView,
    summary="Изменить профиль исполнителя",
    description=(
        "Правит город, описание, доступность и рейтинг профиля: без доступности исполнитель "
        "пропадает из публичного каталога. Действие пишется в аудит."
    ),
    responses=error_responses(401, 403, 404, 422),
)
async def update_executor_profile(
    executor_user_id: ExecutorUserId,
    payload: AdminExecutorProfileUpdate,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> ExecutorProfileView:
    profile = await profiles_service.update_by_admin(
        session,
        admin,
        executor_user_id,
        AdminProfilePatch(
            city=payload.city,
            description=payload.description,
            is_available=payload.is_available,
            rating=payload.rating,
            reviews_count=payload.reviews_count,
        ),
        ip,
    )
    return ExecutorProfileView.from_profile(profile)


@router.post(
    "/subscriptions/manual",
    response_model=ManualSubscriptionResult,
    summary="Активировать подписку вручную",
    description=(
        "Выдаёт или продлевает подписку исполнителя без оплаты — на случай сбоя шлюза. "
        "Действие пишется в аудит с указанием администратора и срока."
    ),
    responses=error_responses(401, 403, 404, 422),
)
async def manual_subscription(
    payload: ManualSubscriptionPayload,
    session: SessionDep,
    admin: AdminUser,
    ip: ClientIp,
) -> ManualSubscriptionResult:
    subscription = await subscriptions_service.manual_activate(
        session, admin, payload.user_id, payload.plan_code, payload.months, ip
    )
    return ManualSubscriptionResult.from_subscription(subscription, payload.plan_code)


def _link_input(item: AdminPartnerLinkInput) -> LinkInput:
    return LinkInput(
        title=item.title,
        target_url=item.target_url,
        is_active=item.is_active,
        valid_from=item.valid_from,
        valid_to=item.valid_to,
    )


async def _admin_user_items(session: SessionDep, users: list[User]) -> list[AdminUserItem]:
    user_ids = [user.id for user in users]
    verifications = await profiles_service.verification_statuses(session, user_ids)
    subscriptions = await subscriptions_service.statuses_by_ids(session, user_ids)
    requests_counts = await requests_admin.requests_count_by_client(session, user_ids)
    items: list[AdminUserItem] = []
    for user in users:
        status = verifications.get(user.id)
        items.append(
            AdminUserItem.from_user(
                user,
                executor_verified=None if status is None else status == VerificationStatus.approved,
                subscription_status=subscriptions.get(user.id),
                requests_count=requests_counts.get(user.id, 0),
            )
        )
    return items


async def _dashboard_series(
    session: SessionDep,
    start: datetime,
    end: datetime,
    start_date: date,
    end_date: date,
    timezone: str,
) -> list[DashboardSeriesPoint]:
    requests_by_day = await requests_stats.daily_requests(session, start, end, timezone)
    responses_by_day = await requests_stats.daily_responses(session, start, end, timezone)
    payments_by_day = await billing_stats.daily_payments_minor(
        session, start, end, timezone
    )
    points: list[DashboardSeriesPoint] = []
    day = start_date
    while day <= end_date:
        key = day.isoformat()
        points.append(
            DashboardSeriesPoint(
                date=day,
                requests=requests_by_day.get(key, 0),
                responses=responses_by_day.get(key, 0),
                payments_minor=payments_by_day.get(key, 0),
            )
        )
        day += timedelta(days=1)
    return points
