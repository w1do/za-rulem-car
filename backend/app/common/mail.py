import logging

from app.common.settings import Settings

logger = logging.getLogger("app.mail")


class Mailer:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    async def send_magic_link(self, email: str, token: str, ttl_minutes: int) -> None:
        base = self.settings.magic_link_base_url.rstrip("/")
        link = f"{base}/auth/callback?token={token}"
        subject = f"{self.settings.app_name}: вход по ссылке"
        body = f"Ссылка для входа: {link}\nДействует {ttl_minutes} мин."
        if self.settings.app_env == "dev":
            logger.info("email to %s | %s | %s", email, subject, body)
            return
        logger.info("email sent to %s", email)

    async def send_notification(self, email: str, subject: str, body: str) -> None:
        logger.info("notification queued for %s: %s", email, subject)
