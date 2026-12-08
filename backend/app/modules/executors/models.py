from datetime import datetime
from typing import Any

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.common.base import JSON_TYPE, Base, TimestampMixin, enum_type
from app.common.enums import ServiceType
from app.modules.executors.enums import VerificationStatus


class ExecutorProfile(TimestampMixin, Base):
    __tablename__ = "executor_profiles"
    __table_args__ = (sa.Index("ix_executor_profiles_coordinates", "base_lat", "base_lon"),)

    user_id: Mapped[int] = mapped_column(
        sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    company_name: Mapped[str] = mapped_column(sa.String(255), nullable=False)
    city: Mapped[str] = mapped_column(
        sa.String(128), nullable=False, default="", server_default=""
    )
    description: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    service_types: Mapped[list[str]] = mapped_column(JSON_TYPE, nullable=False, default=list)
    base_lat: Mapped[float] = mapped_column(sa.Float, nullable=False)
    base_lon: Mapped[float] = mapped_column(sa.Float, nullable=False)
    radius_km: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    is_available: Mapped[bool] = mapped_column(
        sa.Boolean, nullable=False, default=True, server_default=sa.true()
    )
    rating: Mapped[float | None] = mapped_column(sa.Float, nullable=True)
    reviews_count: Mapped[int] = mapped_column(
        sa.Integer, nullable=False, default=0, server_default="0"
    )
    phone: Mapped[str | None] = mapped_column(sa.String(32), nullable=True)
    documents: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON_TYPE, nullable=True)
    verification_status: Mapped[VerificationStatus] = mapped_column(
        enum_type(VerificationStatus, 16), nullable=False, default=VerificationStatus.none
    )
    verification_reason: Mapped[str | None] = mapped_column(sa.String(500), nullable=True)
    verified_at: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)

    @property
    def service_type_values(self) -> list[ServiceType]:
        return [ServiceType(value) for value in self.service_types]
