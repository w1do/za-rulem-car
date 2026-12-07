from fastapi import APIRouter, Header, Request, status

from app.common.db import SessionDep
from app.common.deps import CurrentUser, SettingsDep
from app.common.errors import error_responses
from app.modules.billing.api.deps import GatewayDep
from app.modules.billing.api.schemas import (
    CheckoutRequest,
    CheckoutResponse,
    PlanList,
    PlanView,
    WebhookAck,
)
from app.modules.billing.service import checkout as checkout_service
from app.modules.billing.service import plans as plans_service
from app.modules.billing.service import webhooks as webhooks_service

router = APIRouter(prefix="/billing", tags=["Тарифы и оплата"])


@router.get(
    "/plans",
    response_model=PlanList,
    summary="Каталог тарифов исполнителя",
    description="Публичный список активных тарифов подписки с ценами в копейках.",
    responses=error_responses(),
)
async def list_plans(session: SessionDep) -> PlanList:
    plans = await plans_service.list_public(session)
    return PlanList(items=[PlanView.from_plan(plan) for plan in plans])


@router.post(
    "/subscriptions/checkout",
    response_model=CheckoutResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Оформить подписку",
    description=(
        "Создаёт платёж на выбранный тариф и возвращает ссылку на страницу оплаты. "
        "Обязателен заголовок Idempotency-Key: повтор с тем же ключом вернёт тот же платёж. "
        "Подписка активируется только после подтверждения платежа вебхуком шлюза."
    ),
    responses=error_responses(401, 404, 409, 422),
)
async def checkout_subscription(
    payload: CheckoutRequest,
    session: SessionDep,
    settings: SettingsDep,
    user: CurrentUser,
    gateway: GatewayDep,
    idempotency_key: str | None = Header(
        default=None,
        alias="Idempotency-Key",
        description="Уникальный ключ запроса, до 128 символов",
    ),
) -> CheckoutResponse:
    key = checkout_service.validate_idempotency_key(idempotency_key)
    payment = await checkout_service.start_subscription_checkout(
        session,
        user,
        payload.plan_code,
        key,
        gateway,
        settings.w1do_return_url,
    )
    return CheckoutResponse(payment_id=str(payment.id), payment_url=payment.redirect_url or "")


@router.post(
    "/webhooks/w1do",
    response_model=WebhookAck,
    summary="Вебхук платёжного шлюза",
    description=(
        "Принимает подтверждение или отказ по платежу от backend.w1do.ru. "
        "Подпись X-Signature — HMAC-SHA256 от сырого тела с секретом из настроек. "
        "Повторный вебхук по тому же событию отвечает 200 и ничего не меняет: "
        "подписка активируется ровно один раз."
    ),
    responses=error_responses(401, 404, 422),
)
async def w1do_webhook(request: Request, session: SessionDep, settings: SettingsDep) -> WebhookAck:
    raw_body = await request.body()
    processed = await webhooks_service.handle(
        session, settings, raw_body, request.headers.get("x-signature")
    )
    return WebhookAck(received=processed)
