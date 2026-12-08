from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.identity.models import User
from app.modules.requests.models import Response, ServiceRequest
from app.modules.requests.repository import responses as responses_repo


async def list_mine(session: AsyncSession, user: User) -> list[tuple[Response, ServiceRequest]]:
    """История откликов исполнителя: каждый отклик вместе с его заявкой."""
    return await responses_repo.list_for_executor(session, user.id)
