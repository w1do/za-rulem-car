from sqlalchemy.ext.asyncio import AsyncSession

from app.common.mail import Mailer
from app.modules.executors.repository import geo as geo_repo


def supports_geo(session: AsyncSession) -> bool:
    return session.get_bind().dialect.name == "postgresql"


async def notify_nearby_executors(
    session: AsyncSession,
    mailer: Mailer,
    *,
    lat: float,
    lon: float,
    subject: str,
    body: str,
) -> int:
    if not supports_geo(session):
        return 0
    emails = await geo_repo.emails_within_radius(session, lat, lon)
    for email in emails:
        await mailer.send_notification(email, subject, body)
    return len(emails)
