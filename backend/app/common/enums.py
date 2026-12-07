from enum import StrEnum


class ServiceType(StrEnum):
    fuel_delivery = "fuel_delivery"
    tech_help = "tech_help"


class UrgencyLevel(StrEnum):
    standard = "standard"
    urgent = "urgent"
    critical = "critical"


SERVICE_TYPE_LABELS: dict[ServiceType, str] = {
    ServiceType.fuel_delivery: "Доставка топлива",
    ServiceType.tech_help: "Техпомощь на дороге",
}

URGENCY_LABELS: dict[UrgencyLevel, str] = {
    UrgencyLevel.standard: "Обычная",
    UrgencyLevel.urgent: "Срочная",
    UrgencyLevel.critical: "Критическая",
}
