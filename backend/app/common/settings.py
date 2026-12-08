from functools import lru_cache
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_DIR = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(PROJECT_DIR / ".env", BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "dev"
    app_name: str = "za-rulem marketplace API"
    app_version: str = "0.1.0"
    log_level: str = "INFO"
    timezone: str = "Europe/Moscow"
    api_prefix: str = "/api/v1"
    web_origin: str = "http://localhost:5173"
    extra_web_origins: str = "http://localhost:4321,http://127.0.0.1:4390,https://za-rulem.org"

    database_url: str = "postgresql+asyncpg://zarulem:zarulem@localhost:5432/zarulem"
    db_echo: bool = False

    cookie_name: str = "zr_session"
    cookie_secure: bool = False
    session_ttl_hours: int = 168
    magic_link_ttl_minutes: int = 15
    magic_link_base_url: str = "http://localhost:5173"
    magic_link_per_email_per_hour: int = 3
    magic_link_per_ip_per_hour: int = 10

    admin_emails: str = ""
    cities: str = "Москва,Санкт-Петербург,Казань,Екатеринбург,Новосибирск"
    service_area_min_lat: float = 41.0
    service_area_max_lat: float = 82.0
    service_area_min_lon: float = 19.0
    service_area_max_lon: float = 190.0
    response_deadline_minutes: int = 60
    ip_hash_salt: str = "dev-salt-change-me"

    w1do_base_url: str = "https://backend.w1do.ru"
    w1do_api_key: str = ""
    w1do_visitor_token: str = ""
    w1do_return_url: str = "https://za-rulem.org/checkout/return"
    w1do_payments_path: str = "/api/v1/pay/payments"
    w1do_timeout_seconds: float = 10.0
    w1do_max_retries: int = 2
    w1do_webhook_secret: str = "dev-webhook-secret-change-me"

    @property
    def admin_email_list(self) -> list[str]:
        return [part.strip().lower() for part in self.admin_emails.split(",") if part.strip()]

    @property
    def city_list(self) -> list[str]:
        return [part.strip() for part in self.cities.split(",") if part.strip()]

    @property
    def cors_origins(self) -> list[str]:
        values = [self.web_origin, *self.extra_web_origins.split(",")]
        return [item.strip() for item in values if item.strip()]

    @property
    def session_ttl_seconds(self) -> int:
        return self.session_ttl_hours * 3600

    @field_validator("timezone")
    @classmethod
    def _validate_timezone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except ZoneInfoNotFoundError as exc:
            raise ValueError("Неизвестная таймзона IANA") from exc
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
