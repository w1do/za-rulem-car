from datetime import datetime
from typing import Any

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.common.base import JSON_TYPE, Base, TimestampMixin, enum_type
from app.common.money import CURRENCY
from app.modules.billing.enums import (
    PaymentPurpose,
    PaymentStatus,
    PlanInterval,
    SubscriptionSource,
    SubscriptionStatus,
)


class Plan(TimestampMixin, Base):
    __tablename__ = "plans"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(sa.String(64), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(sa.String(128), nullable=False)
    description: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    price_minor: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    currency: Mapped[str] = mapped_column(
        sa.String(3), nullable=False, default=CURRENCY, server_default=CURRENCY
    )
    interval: Mapped[PlanInterval] = mapped_column(
        enum_type(PlanInterval, 16), nullable=False, default=PlanInterval.month
    )
    features: Mapped[list[str]] = mapped_column(JSON_TYPE, nullable=False, default=list)
    is_active: Mapped[bool] = mapped_column(
        sa.Boolean, nullable=False, default=True, server_default=sa.true()
    )

    @property
    def period_months(self) -> int:
        return 12 if self.interval == PlanInterval.year else 1


class Subscription(TimestampMixin, Base):
    __tablename__ = "subscriptions"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    plan_id: Mapped[int] = mapped_column(sa.ForeignKey("plans.id"), nullable=False)
    status: Mapped[SubscriptionStatus] = mapped_column(
        enum_type(SubscriptionStatus, 16), nullable=False
    )
    source: Mapped[SubscriptionSource] = mapped_column(
        enum_type(SubscriptionSource, 16), nullable=False
    )
    started_at: Mapped[datetime] = mapped_column(sa.DateTime(timezone=True), nullable=False)
    current_period_ends_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), nullable=False
    )
    canceled_at: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)


class Payment(TimestampMixin, Base):
    __tablename__ = "payments"
    __table_args__ = (
        sa.UniqueConstraint(
            "user_id", "idempotency_key", name="uq_payments_user_id_idempotency_key"
        ),
        sa.Index("ix_payments_request_id", "request_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    purpose: Mapped[PaymentPurpose] = mapped_column(enum_type(PaymentPurpose, 16), nullable=False)
    status: Mapped[PaymentStatus] = mapped_column(enum_type(PaymentStatus, 16), nullable=False)
    amount_minor: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    currency: Mapped[str] = mapped_column(
        sa.String(3), nullable=False, default=CURRENCY, server_default=CURRENCY
    )
    plan_id: Mapped[int | None] = mapped_column(sa.ForeignKey("plans.id"), nullable=True)
    request_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey("service_requests.id", ondelete="SET NULL"), nullable=True
    )
    provider: Mapped[str] = mapped_column(
        sa.String(32), nullable=False, default="w1do", server_default="w1do"
    )
    provider_payment_id: Mapped[str | None] = mapped_column(
        sa.String(128), nullable=True, index=True
    )
    redirect_url: Mapped[str | None] = mapped_column(sa.String(2048), nullable=True)
    idempotency_key: Mapped[str | None] = mapped_column(sa.String(128), nullable=True)
    description: Mapped[str | None] = mapped_column(sa.String(255), nullable=True)
    paid_at: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)


class WebhookEvent(Base):
    __tablename__ = "payment_webhook_events"
    __table_args__ = (
        sa.UniqueConstraint("provider", "event_id", name="uq_webhook_provider_event"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    provider: Mapped[str] = mapped_column(sa.String(32), nullable=False)
    event_id: Mapped[str] = mapped_column(sa.String(128), nullable=False)
    event_type: Mapped[str | None] = mapped_column(sa.String(64), nullable=True)
    payload: Mapped[dict[str, Any] | None] = mapped_column(JSON_TYPE, nullable=True)
    received_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
    )
    processed_at: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)


class UrgencyRule(TimestampMixin, Base):
    __tablename__ = "urgency_rules"

    id: Mapped[int] = mapped_column(primary_key=True)
    version: Mapped[int] = mapped_column(sa.Integer, unique=True, nullable=False)
    amounts: Mapped[dict[str, int]] = mapped_column(JSON_TYPE, nullable=False, default=dict)
    valid_from: Mapped[datetime] = mapped_column(sa.DateTime(timezone=True), nullable=False)
    valid_to: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(
        sa.Boolean, nullable=False, default=True, server_default=sa.true()
    )
    created_by_user_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
