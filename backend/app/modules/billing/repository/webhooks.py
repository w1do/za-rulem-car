from datetime import datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.billing.models import WebhookEvent


async def get_by_event_id(
    session: AsyncSession, provider: str, event_id: str
) -> WebhookEvent | None:
    return await session.scalar(
        select(WebhookEvent)
        .where(WebhookEvent.provider == provider)
        .where(WebhookEvent.event_id == event_id)
    )


async def add(
    session: AsyncSession,
    provider: str,
    event_id: str,
    event_type: str | None,
    payload: dict[str, Any] | None,
) -> WebhookEvent:
    event = WebhookEvent(
        provider=provider, event_id=event_id, event_type=event_type, payload=payload
    )
    session.add(event)
    await session.flush()
    return event


def mark_processed(event: WebhookEvent, moment: datetime) -> None:
    event.processed_at = moment
