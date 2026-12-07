from enum import StrEnum


class PartnerCategory(StrEnum):
    fuel_card = "fuel_card"
    gas_station = "gas_station"
    insurance = "insurance"
    parts = "parts"
    auto_goods = "auto_goods"
    auto_service = "auto_service"


class ModerationStatus(StrEnum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class BannerPlacement(StrEnum):
    home = "home"
    requests = "requests"
    partners = "partners"
    affiliate = "affiliate"


PARTNER_CATEGORY_LABELS: dict[PartnerCategory, str] = {
    PartnerCategory.fuel_card: "Топливные карты",
    PartnerCategory.gas_station: "Заправки",
    PartnerCategory.insurance: "Страховки",
    PartnerCategory.parts: "Запчасти",
    PartnerCategory.auto_goods: "Автотовары",
    PartnerCategory.auto_service: "Автосервисы и службы",
}
