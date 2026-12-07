import logging

logger = logging.getLogger("app.mail")


class Mailer:
    async def send_magic_link(self, email: str, token: str, ttl_minutes: int) -> None:
        logger.info("magic link issued for %s, ttl %s min", email, ttl_minutes)

    async def send_notification(self, email: str, subject: str, body: str) -> None:
        logger.info("notification queued for %s: %s", email, subject)
