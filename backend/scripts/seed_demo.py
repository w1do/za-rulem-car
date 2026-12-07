import asyncio
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.db import create_engine, create_session_factory
from app.common.enums import ServiceType, UrgencyLevel
from app.common.settings import Settings
from app.modules.billing.enums import PlanInterval, SubscriptionSource, SubscriptionStatus
from app.modules.billing.models import Plan, Subscription
from app.modules.executors.enums import VerificationStatus
from app.modules.executors.models import ExecutorProfile
from app.modules.identity.enums import Role
from app.modules.identity.models import User, UserRole
from app.modules.partners.enums import BannerPlacement, ModerationStatus, PartnerCategory
from app.modules.partners.models import Banner, Partner, PartnerLink
from app.modules.requests.enums import (
    DisputeStatus,
    RequestStatus,
    ResponseStatus,
    UrgencyPaymentStatus,
)
from app.modules.requests.models import Dispute, DisputeEvent, Response, ServiceRequest

EXECUTOR_EMAIL = "executor@demo.za-rulem.org"
CLIENT_EMAIL = "client@demo.za-rulem.org"

Counters = dict[str, int]


def _track(created: Counters, existing: Counters, key: str, is_new: bool) -> None:
    bucket = created if is_new else existing
    bucket[key] = bucket.get(key, 0) + 1


async def _ensure_user(session: AsyncSession, email: str, roles: list[Role]) -> tuple[User, bool]:
    user = await session.scalar(select(User).where(User.email == email))
    if user is not None:
        return user, False
    user = User(email=email, is_active=True, email_verified_at=datetime.now(UTC))
    user.roles = [UserRole(role=role) for role in roles]
    session.add(user)
    await session.flush()
    return user, True


async def _ensure_partner(
    session: AsyncSession,
    *,
    slug: str,
    name: str,
    category: PartnerCategory,
    description: str,
    address: str,
    lat: float,
    lon: float,
    phone: str,
    website_url: str,
    logo_url: str,
    is_ad: bool,
    links: list[tuple[str, str]],
) -> tuple[Partner, bool]:
    partner = await session.scalar(select(Partner).where(Partner.slug == slug))
    if partner is not None:
        return partner, False
    partner = Partner(
        slug=slug,
        name=name,
        category=category,
        description=description,
        address=address,
        lat=lat,
        lon=lon,
        phone=phone,
        website_url=website_url,
        logo_url=logo_url,
        is_ad=is_ad,
        is_active=True,
        moderation_status=ModerationStatus.approved,
        links=[PartnerLink(title=title, target_url=target_url) for title, target_url in links],
    )
    session.add(partner)
    await session.flush()
    return partner, True


async def _ensure_banner(
    session: AsyncSession,
    *,
    placement: BannerPlacement,
    title: str,
    image_url: str,
    target_url: str,
    valid_from: datetime,
    valid_to: datetime,
) -> tuple[Banner, bool]:
    banner = await session.scalar(
        select(Banner).where(Banner.placement == placement).where(Banner.title == title)
    )
    if banner is not None:
        return banner, False
    banner = Banner(
        placement=placement,
        title=title,
        image_url=image_url,
        target_url=target_url,
        is_active=True,
        valid_from=valid_from,
        valid_to=valid_to,
    )
    session.add(banner)
    await session.flush()
    return banner, True


async def _ensure_plan(session: AsyncSession) -> Plan:
    plan = await session.scalar(select(Plan).where(Plan.code == "start"))
    if plan is not None:
        return plan
    plan = Plan(
        code="start",
        name="Старт",
        description="Лента заявок и отклики для одного экипажа",
        price_minor=199000,
        interval=PlanInterval.month,
        features=["Лента заявок", "Отклики", "История заявок"],
        is_active=True,
    )
    session.add(plan)
    await session.flush()
    return plan


async def _ensure_profile(
    session: AsyncSession, executor: User, now: datetime
) -> tuple[ExecutorProfile, bool]:
    profile = await session.get(ExecutorProfile, executor.id)
    if profile is not None:
        return profile, False
    profile = ExecutorProfile(
        user_id=executor.id,
        company_name="Топливо 24",
        description="Доставка дизельного топлива и бензина, техпомощь на дороге. Две бригады.",
        service_types=[ServiceType.fuel_delivery.value, ServiceType.tech_help.value],
        base_lat=55.7550,
        base_lon=37.6200,
        radius_km=80,
        phone="+7 999 000-11-22",
        documents=[{"kind": "passport", "url": "https://files.za-rulem.org/demo/passport.pdf"}],
        verification_status=VerificationStatus.approved,
        verified_at=now - timedelta(days=5),
    )
    session.add(profile)
    await session.flush()
    return profile, True


async def _ensure_subscription(
    session: AsyncSession, executor: User, plan: Plan, now: datetime
) -> tuple[Subscription, bool]:
    subscription = await session.scalar(
        select(Subscription).where(Subscription.user_id == executor.id).limit(1)
    )
    if subscription is not None:
        return subscription, False
    subscription = Subscription(
        user_id=executor.id,
        plan_id=plan.id,
        status=SubscriptionStatus.active,
        source=SubscriptionSource.manual,
        started_at=now - timedelta(days=3),
        current_period_ends_at=now + timedelta(days=27),
    )
    session.add(subscription)
    await session.flush()
    return subscription, True


async def _ensure_request(
    session: AsyncSession,
    *,
    contact_phone: str,
    service_type: ServiceType,
    lat: float,
    lon: float,
    contact_name: str,
    contact_email: str | None,
    client_user_id: int | None,
    comment: str,
    urgency: UrgencyLevel,
    urgency_amount_minor: int,
    urgency_payment_status: UrgencyPaymentStatus,
    status: RequestStatus,
    moderation_status: ModerationStatus,
    created_at: datetime,
    published_at: datetime | None,
    responses_count: int,
) -> tuple[ServiceRequest, bool]:
    request = await session.scalar(
        select(ServiceRequest)
        .where(ServiceRequest.contact_phone == contact_phone)
        .where(ServiceRequest.comment == comment)
    )
    if request is not None:
        return request, False
    request = ServiceRequest(
        client_user_id=client_user_id,
        service_type=service_type,
        lat=lat,
        lon=lon,
        contact_name=contact_name,
        contact_phone=contact_phone,
        contact_email=contact_email,
        comment=comment,
        urgency=urgency,
        urgency_rule_version=1 if urgency_amount_minor else None,
        urgency_amount_minor=urgency_amount_minor,
        urgency_payment_status=urgency_payment_status,
        status=status,
        moderation_status=moderation_status,
        created_at=created_at,
        published_at=published_at,
        responses_count=responses_count,
    )
    session.add(request)
    await session.flush()
    return request, True


async def _ensure_response(
    session: AsyncSession,
    *,
    request: ServiceRequest,
    executor: User,
    message: str,
    price_minor: int,
    status: ResponseStatus,
    created_at: datetime,
) -> tuple[Response, bool]:
    response = await session.scalar(
        select(Response)
        .where(Response.request_id == request.id)
        .where(Response.executor_user_id == executor.id)
    )
    if response is not None:
        return response, False
    response = Response(
        request_id=request.id,
        executor_user_id=executor.id,
        executor_company_name="Топливо 24",
        executor_phone="+7 999 000-11-22",
        message=message,
        price_minor=price_minor,
        status=status,
        created_at=created_at,
    )
    session.add(response)
    await session.flush()
    return response, True


async def _ensure_dispute(
    session: AsyncSession, *, request: ServiceRequest, client: User, now: datetime
) -> tuple[Dispute, bool]:
    dispute = await session.scalar(select(Dispute).where(Dispute.request_id == request.id))
    if dispute is not None:
        return dispute, False
    dispute = Dispute(
        request_id=request.id,
        opened_by_user_id=client.id,
        reason="Топливо привезли с задержкой на два часа",
        comment="Водитель приехал позже согласованного времени, чек не предоставил.",
        status=DisputeStatus.open,
        created_at=now - timedelta(minutes=10),
    )
    session.add(dispute)
    await session.flush()
    session.add(
        DisputeEvent(
            dispute_id=dispute.id,
            actor_user_id=client.id,
            action="opened",
            comment="Водитель приехал позже согласованного времени, чек не предоставил.",
        )
    )
    await session.flush()
    return dispute, True


async def seed(session: AsyncSession) -> tuple[Counters, Counters]:
    created: Counters = {}
    existing: Counters = {}
    now = datetime.now(UTC)

    executor, is_new = await _ensure_user(
        session, EXECUTOR_EMAIL, [Role.client, Role.executor]
    )
    _track(created, existing, "users", is_new)
    client, is_new = await _ensure_user(session, CLIENT_EMAIL, [Role.client])
    _track(created, existing, "users", is_new)

    plan = await _ensure_plan(session)
    _, is_new = await _ensure_profile(session, executor, now)
    _track(created, existing, "profiles", is_new)
    _, is_new = await _ensure_subscription(session, executor, plan, now)
    _track(created, existing, "subscriptions", is_new)

    partners: list[dict[str, Any]] = [
        {
            "slug": "zalivay-fuel-cards",
            "name": "Топливные карты «Заливай»",
            "category": PartnerCategory.fuel_card,
            "description": (
                "Топливные карты для автопарков: скидка 7% на АЗС и постоплата за месяц."
            ),
            "address": "Москва, Ленинградский проспект, 36",
            "lat": 55.7900,
            "lon": 37.5400,
            "phone": "+7 495 100-20-30",
            "website_url": "https://zalivay.example",
            "logo_url": "https://cdn.za-rulem.org/demo/zalivay-logo.png",
            "is_ad": True,
            "links": [
                ("Оформить карту «Заливай»", "https://zalivay.example/cards"),
                ("Тарифы для автопарка", "https://zalivay.example/fleet"),
            ],
        },
        {
            "slug": "garage-24",
            "name": "Автосервис «Гараж 24»",
            "category": PartnerCategory.auto_service,
            "description": "Круглосуточный сервис: диагностика, шиномонтаж, ремонт подвески.",
            "address": "Москва, Варшавское шоссе, 170Г",
            "lat": 55.6200,
            "lon": 37.6000,
            "phone": "+7 495 200-30-40",
            "website_url": "https://garage24.example",
            "logo_url": "https://cdn.za-rulem.org/demo/garage24-logo.png",
            "is_ad": True,
            "links": [("Записаться на диагностику", "https://garage24.example/booking")],
        },
        {
            "slug": "doroga-insurance",
            "name": "Страховая компания «Дорога»",
            "category": PartnerCategory.insurance,
            "description": "ОСАГО и каско с выездным оформлением в Москве и Московской области.",
            "address": "Москва, Кутузовский проспект, 12",
            "lat": 55.7400,
            "lon": 37.5300,
            "phone": "+7 495 300-40-50",
            "website_url": "https://doroga.example",
            "logo_url": "https://cdn.za-rulem.org/demo/doroga-logo.png",
            "is_ad": False,
            "links": [("Рассчитать ОСАГО", "https://doroga.example/osago")],
        },
    ]
    for partner_data in partners:
        _, is_new = await _ensure_partner(session, **partner_data)
        _track(created, existing, "partners", is_new)

    banners = [
        {
            "placement": BannerPlacement.home,
            "title": "Скидка 7% на топливные карты «Заливай»",
            "image_url": "https://cdn.za-rulem.org/demo/banner-fuel-cards.png",
            "target_url": "https://zalivay.example/cards",
        },
        {
            "placement": BannerPlacement.affiliate,
            "title": "Оформить карту «Заливай»",
            "image_url": "https://cdn.za-rulem.org/demo/banner-affiliate.png",
            "target_url": "https://zalivay.example/cards",
        },
    ]
    for banner_data in banners:
        _, is_new = await _ensure_banner(
            session,
            **banner_data,
            valid_from=now - timedelta(days=1),
            valid_to=now + timedelta(days=30),
        )
        _track(created, existing, "banners", is_new)

    _, is_new = await _ensure_request(
        session,
        contact_phone="+7 916 200-50-50",
        service_type=ServiceType.fuel_delivery,
        lat=55.8892,
        lon=37.4450,
        contact_name="Ольга",
        contact_email=None,
        client_user_id=None,
        comment="Срочно нужен бензин АИ-92, 10 литров: стою на обочине у Химок.",
        urgency=UrgencyLevel.critical,
        urgency_amount_minor=150000,
        urgency_payment_status=UrgencyPaymentStatus.pending,
        status=RequestStatus.pending_payment,
        moderation_status=ModerationStatus.pending,
        created_at=now - timedelta(minutes=5),
        published_at=None,
        responses_count=0,
    )
    _track(created, existing, "requests", is_new)

    fresh_request, is_new = await _ensure_request(
        session,
        contact_phone="+7 916 200-10-10",
        service_type=ServiceType.fuel_delivery,
        lat=55.7615,
        lon=37.6230,
        contact_name="Дмитрий",
        contact_email=None,
        client_user_id=None,
        comment="Закончился бензин на внешней стороне МКАД, 71-й км. Нужен АИ-95, 20 литров.",
        urgency=UrgencyLevel.standard,
        urgency_amount_minor=0,
        urgency_payment_status=UrgencyPaymentStatus.not_required,
        status=RequestStatus.new,
        moderation_status=ModerationStatus.approved,
        created_at=now - timedelta(minutes=15),
        published_at=now - timedelta(minutes=15),
        responses_count=1,
    )
    _track(created, existing, "requests", is_new)

    _, is_new = await _ensure_request(
        session,
        contact_phone="+7 916 200-20-20",
        service_type=ServiceType.tech_help,
        lat=55.7517,
        lon=37.6150,
        contact_name="Мария",
        contact_email=CLIENT_EMAIL,
        client_user_id=client.id,
        comment="Прокол колеса на Садовом кольце, запаски нет. Нужна помощь с шиномонтажом.",
        urgency=UrgencyLevel.urgent,
        urgency_amount_minor=50000,
        urgency_payment_status=UrgencyPaymentStatus.paid,
        status=RequestStatus.new,
        moderation_status=ModerationStatus.approved,
        created_at=now - timedelta(minutes=25),
        published_at=now - timedelta(minutes=20),
        responses_count=0,
    )
    _track(created, existing, "requests", is_new)

    accepted_request, is_new = await _ensure_request(
        session,
        contact_phone="+7 916 200-30-30",
        service_type=ServiceType.fuel_delivery,
        lat=55.7900,
        lon=37.5400,
        contact_name="Алексей",
        contact_email=CLIENT_EMAIL,
        client_user_id=client.id,
        comment=(
            "Нужна доставка дизельного топлива, 50 литров, "
            "на Ленинградский проспект, 36."
        ),
        urgency=UrgencyLevel.standard,
        urgency_amount_minor=0,
        urgency_payment_status=UrgencyPaymentStatus.not_required,
        status=RequestStatus.accepted,
        moderation_status=ModerationStatus.approved,
        created_at=now - timedelta(minutes=62),
        published_at=now - timedelta(minutes=60),
        responses_count=1,
    )
    _track(created, existing, "requests", is_new)

    _, is_new = await _ensure_request(
        session,
        contact_phone="+7 916 200-40-40",
        service_type=ServiceType.tech_help,
        lat=55.7000,
        lon=37.7000,
        contact_name="Сергей",
        contact_email=None,
        client_user_id=None,
        comment="Стучит подвеска после ямы на МКАД, нужен осмотр на месте.",
        urgency=UrgencyLevel.standard,
        urgency_amount_minor=0,
        urgency_payment_status=UrgencyPaymentStatus.not_required,
        status=RequestStatus.new,
        moderation_status=ModerationStatus.approved,
        created_at=now - timedelta(hours=3),
        published_at=now - timedelta(hours=3),
        responses_count=0,
    )
    _track(created, existing, "requests", is_new)

    accepted_response, is_new = await _ensure_response(
        session,
        request=accepted_request,
        executor=executor,
        message="Привезу дизель в течение часа, оплата после доставки.",
        price_minor=450000,
        status=ResponseStatus.accepted,
        created_at=now - timedelta(minutes=55),
    )
    _track(created, existing, "responses", is_new)

    _, is_new = await _ensure_response(
        session,
        request=fresh_request,
        executor=executor,
        message="Могу подъехать через 30 минут, АИ-95 в наличии.",
        price_minor=160000,
        status=ResponseStatus.pending,
        created_at=now - timedelta(minutes=10),
    )
    _track(created, existing, "responses", is_new)

    if accepted_request.accepted_response_id is None:
        accepted_request.accepted_response_id = accepted_response.id
        await session.flush()

    _, is_new = await _ensure_dispute(
        session, request=accepted_request, client=client, now=now
    )
    _track(created, existing, "disputes", is_new)

    return created, existing


def _format(counters: Counters) -> str:
    if not counters:
        return "нет"
    return ", ".join(f"{key}={value}" for key, value in sorted(counters.items()))


async def main() -> None:
    settings = Settings()
    engine = create_engine(settings)
    session_factory = create_session_factory(engine)
    try:
        async with session_factory() as session:
            created, existing = await seed(session)
            await session.commit()
    finally:
        await engine.dispose()
    print(f"seed: создано — {_format(created)}")
    print(f"seed: уже было — {_format(existing)}")


if __name__ == "__main__":
    asyncio.run(main())
