from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import NotFoundError
from app.modules.identity.models import User
from app.modules.identity.service import audit as audit_service
from app.modules.requests.enums import DisputeStatus
from app.modules.requests.models import Dispute, DisputeEvent
from app.modules.requests.repository import disputes as disputes_repo
from app.modules.requests.service import requests as requests_service


@dataclass(frozen=True)
class DisputeUpdate:
    status: DisputeStatus | None
    resolution: str | None


async def open(
    session: AsyncSession, user: User, request_id: int, reason: str, comment: str | None
) -> Dispute:
    await requests_service.get_owned(session, user, request_id)
    dispute = Dispute(
        request_id=request_id,
        opened_by_user_id=user.id,
        reason=reason,
        comment=comment,
        status=DisputeStatus.open,
    )
    await disputes_repo.add(session, dispute)
    await disputes_repo.add_event(session, dispute.id, user.id, "opened", comment)
    return dispute


async def list_with_events(
    session: AsyncSession,
) -> tuple[list[Dispute], dict[int, list[DisputeEvent]]]:
    disputes = await disputes_repo.list_all(session)
    events = await disputes_repo.events_for(session, [item.id for item in disputes])
    return disputes, events


async def update_by_admin(
    session: AsyncSession,
    actor: User,
    dispute_id: int,
    payload: DisputeUpdate,
    ip: str | None,
) -> Dispute:
    dispute = await disputes_repo.get(session, dispute_id)
    if dispute is None:
        raise NotFoundError("Спор не найден")
    if payload.status is not None:
        dispute.status = payload.status
    if payload.resolution is not None:
        dispute.resolution = payload.resolution
    await session.flush()
    await disputes_repo.add_event(
        session,
        dispute.id,
        actor.id,
        f"status:{dispute.status.value}",
        payload.resolution,
    )
    await audit_service.record(
        session,
        actor=actor,
        action="dispute.update",
        entity_type="dispute",
        entity_id=dispute.id,
        payload={"status": dispute.status.value, "resolution": dispute.resolution},
        ip=ip,
    )
    return dispute
