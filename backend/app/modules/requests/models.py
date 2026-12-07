from datetime import datetime

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.common.base import Base, TimestampMixin, enum_type
from app.common.enums import ServiceType, UrgencyLevel
from app.modules.requests.enums import (
    DisputeStatus,
    ModerationStatus,
    RequestStatus,
    ResponseStatus,
    UrgencyPaymentStatus,
)


class ServiceRequest(TimestampMixin, Base):
    __tablename__ = "service_requests"
    __table_args__ = (
        sa.Index("ix_service_requests_feed", "status", "published_at"),
        sa.Index("ix_service_requests_client", "client_user_id"),
        sa.Index("ix_service_requests_coordinates", "lat", "lon"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    client_user_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    service_type: Mapped[ServiceType] = mapped_column(enum_type(ServiceType, 32), nullable=False)
    lat: Mapped[float] = mapped_column(sa.Float, nullable=False)
    lon: Mapped[float] = mapped_column(sa.Float, nullable=False)
    contact_name: Mapped[str] = mapped_column(sa.String(128), nullable=False)
    contact_phone: Mapped[str] = mapped_column(sa.String(32), nullable=False)
    contact_email: Mapped[str | None] = mapped_column(sa.String(320), nullable=True)
    comment: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    urgency: Mapped[UrgencyLevel] = mapped_column(enum_type(UrgencyLevel, 16), nullable=False)
    urgency_rule_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey("urgency_rules.id", ondelete="SET NULL"), nullable=True
    )
    urgency_rule_version: Mapped[int | None] = mapped_column(sa.Integer, nullable=True)
    urgency_amount_minor: Mapped[int] = mapped_column(
        sa.Integer, nullable=False, default=0, server_default="0"
    )
    urgency_payment_status: Mapped[UrgencyPaymentStatus] = mapped_column(
        enum_type(UrgencyPaymentStatus, 16),
        nullable=False,
        default=UrgencyPaymentStatus.not_required,
        server_default=UrgencyPaymentStatus.not_required.value,
    )
    status: Mapped[RequestStatus] = mapped_column(enum_type(RequestStatus, 24), nullable=False)
    moderation_status: Mapped[ModerationStatus] = mapped_column(
        enum_type(ModerationStatus, 16), nullable=False, default=ModerationStatus.pending
    )
    moderation_reason: Mapped[str | None] = mapped_column(sa.String(500), nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)
    accepted_response_id: Mapped[int | None] = mapped_column(sa.Integer, nullable=True)
    responses_count: Mapped[int] = mapped_column(
        sa.Integer, nullable=False, default=0, server_default="0"
    )


class Response(Base):
    __tablename__ = "responses"
    __table_args__ = (
        sa.UniqueConstraint("request_id", "executor_user_id", name="uq_responses_request_executor"),
        sa.Index("ix_responses_executor", "executor_user_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    request_id: Mapped[int] = mapped_column(
        sa.ForeignKey("service_requests.id", ondelete="CASCADE"), nullable=False
    )
    executor_user_id: Mapped[int] = mapped_column(
        sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    executor_company_name: Mapped[str] = mapped_column(sa.String(255), nullable=False)
    executor_phone: Mapped[str | None] = mapped_column(sa.String(32), nullable=True)
    message: Mapped[str] = mapped_column(sa.Text, nullable=False)
    price_minor: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    status: Mapped[ResponseStatus] = mapped_column(enum_type(ResponseStatus, 16), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True),
        server_default=sa.func.now(),
        onupdate=sa.func.now(),
        nullable=False,
    )


class Dispute(TimestampMixin, Base):
    __tablename__ = "disputes"

    id: Mapped[int] = mapped_column(primary_key=True)
    request_id: Mapped[int] = mapped_column(
        sa.ForeignKey("service_requests.id", ondelete="CASCADE"), nullable=False, index=True
    )
    opened_by_user_id: Mapped[int] = mapped_column(
        sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=False
    )
    reason: Mapped[str] = mapped_column(sa.String(255), nullable=False)
    comment: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    status: Mapped[DisputeStatus] = mapped_column(enum_type(DisputeStatus, 16), nullable=False)
    resolution: Mapped[str | None] = mapped_column(sa.Text, nullable=True)


class DisputeEvent(Base):
    __tablename__ = "dispute_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    dispute_id: Mapped[int] = mapped_column(
        sa.ForeignKey("disputes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    actor_user_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    action: Mapped[str] = mapped_column(sa.String(64), nullable=False)
    comment: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
    )
