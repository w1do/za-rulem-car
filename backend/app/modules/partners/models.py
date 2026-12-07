from datetime import date, datetime

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.base import Base, TimestampMixin, enum_type
from app.modules.partners.enums import BannerPlacement, ModerationStatus, PartnerCategory


class Partner(TimestampMixin, Base):
    __tablename__ = "partners"
    __table_args__ = (
        sa.Index("ix_partners_published", "moderation_status", "is_active"),
        sa.Index("ix_partners_coordinates", "lat", "lon"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(sa.String(128), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(sa.String(255), nullable=False)
    category: Mapped[PartnerCategory] = mapped_column(
        enum_type(PartnerCategory, 32), nullable=False
    )
    description: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    address: Mapped[str] = mapped_column(sa.String(500), nullable=False)
    lat: Mapped[float] = mapped_column(sa.Float, nullable=False)
    lon: Mapped[float] = mapped_column(sa.Float, nullable=False)
    phone: Mapped[str | None] = mapped_column(sa.String(32), nullable=True)
    website_url: Mapped[str | None] = mapped_column(sa.String(2048), nullable=True)
    logo_url: Mapped[str | None] = mapped_column(sa.String(2048), nullable=True)
    is_ad: Mapped[bool] = mapped_column(
        sa.Boolean, nullable=False, default=True, server_default=sa.true()
    )
    is_active: Mapped[bool] = mapped_column(
        sa.Boolean, nullable=False, default=True, server_default=sa.true()
    )
    moderation_status: Mapped[ModerationStatus] = mapped_column(
        enum_type(ModerationStatus, 16), nullable=False, default=ModerationStatus.pending
    )

    links: Mapped[list["PartnerLink"]] = relationship(
        back_populates="partner", lazy="selectin", cascade="all, delete-orphan"
    )


class PartnerLink(TimestampMixin, Base):
    __tablename__ = "partner_links"

    id: Mapped[int] = mapped_column(primary_key=True)
    partner_id: Mapped[int] = mapped_column(
        sa.ForeignKey("partners.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(sa.String(255), nullable=False)
    target_url: Mapped[str] = mapped_column(sa.String(2048), nullable=False)
    is_active: Mapped[bool] = mapped_column(
        sa.Boolean, nullable=False, default=True, server_default=sa.true()
    )
    valid_from: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)
    valid_to: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)

    partner: Mapped[Partner] = relationship(back_populates="links")


class LinkClick(Base):
    __tablename__ = "link_clicks"
    __table_args__ = (
        sa.UniqueConstraint("link_id", "ip_hash", "click_day", name="uq_link_clicks_daily"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    link_id: Mapped[int] = mapped_column(
        sa.ForeignKey("partner_links.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ip_hash: Mapped[str] = mapped_column(sa.String(64), nullable=False)
    click_day: Mapped[date] = mapped_column(sa.Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
    )


class Banner(TimestampMixin, Base):
    __tablename__ = "banners"
    __table_args__ = (sa.Index("ix_banners_placement", "placement", "is_active"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    placement: Mapped[BannerPlacement] = mapped_column(
        enum_type(BannerPlacement, 32), nullable=False
    )
    title: Mapped[str] = mapped_column(sa.String(255), nullable=False)
    image_url: Mapped[str] = mapped_column(sa.String(2048), nullable=False)
    target_url: Mapped[str] = mapped_column(sa.String(2048), nullable=False)
    is_active: Mapped[bool] = mapped_column(
        sa.Boolean, nullable=False, default=True, server_default=sa.true()
    )
    valid_from: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)
    valid_to: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True), nullable=True)


class AdImpression(Base):
    __tablename__ = "ad_impressions"
    __table_args__ = (
        sa.UniqueConstraint("subject", "ip_hash", "impression_day", name="uq_ad_impressions_daily"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    subject: Mapped[str] = mapped_column(sa.String(64), nullable=False)
    ip_hash: Mapped[str] = mapped_column(sa.String(64), nullable=False)
    impression_day: Mapped[date] = mapped_column(sa.Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
    )
