from datetime import datetime

from pydantic import BaseModel, Field

from app.modules.billing.enums import PlanInterval
from app.modules.billing.models import Plan


class PlanView(BaseModel):
    code: str = Field(description="Код тарифа для оформления подписки")
    name: str = Field(description="Название тарифа")
    price_minor: int = Field(description="Цена за период в копейках")
    currency: str = Field(description="Валюта, всегда RUB")
    interval: PlanInterval = Field(description="Период списания: month или year")
    features: list[str] = Field(description="Что входит в тариф")
    is_active: bool = Field(description="Тариф доступен к оформлению")

    @classmethod
    def from_plan(cls, plan: Plan) -> "PlanView":
        return cls(
            code=plan.code,
            name=plan.name,
            price_minor=plan.price_minor,
            currency=plan.currency,
            interval=plan.interval,
            features=list(plan.features),
            is_active=plan.is_active,
        )


class PlanList(BaseModel):
    items: list[PlanView] = Field(description="Активные тарифы по возрастанию цены")


class CheckoutRequest(BaseModel):
    plan_code: str = Field(min_length=2, max_length=64, description="Код тарифа из каталога")


class CheckoutResponse(BaseModel):
    payment_id: int = Field(description="Идентификатор платежа в нашей системе")
    payment_url: str = Field(
        description="Ссылка на страницу оплаты у платёжного шлюза; пустая строка, "
        "если провайдер подтверждает платёж вручную"
    )


class WebhookAck(BaseModel):
    received: bool = Field(description="Вебхук принят и обработан либо уже был обработан ранее")


class SubscriptionView(BaseModel):
    plan_code: str | None = Field(description="Код активного или последнего тарифа")
    status: str = Field(description="active, expired, canceled, past_due или none")
    expires_at: datetime | None = Field(description="Окончание оплаченного периода")
