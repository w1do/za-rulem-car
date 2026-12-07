from datetime import datetime, timedelta

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.identity.models import AuthSession, MagicLinkToken


async def create_magic_link(
    session: AsyncSession, email: str, token_hash: str, expires_at: datetime, ip: str | None
) -> MagicLinkToken:
    token = MagicLinkToken(email=email, token_hash=token_hash, expires_at=expires_at, ip=ip)
    session.add(token)
    await session.flush()
    return token


async def count_magic_links(
    session: AsyncSession, created_after: datetime, **filters: str | None
) -> int:
    statement = select(func.count()).select_from(MagicLinkToken)
    statement = statement.where(MagicLinkToken.created_at >= created_after)
    if filters.get("email") is not None:
        statement = statement.where(MagicLinkToken.email == filters["email"])
    if filters.get("ip") is not None:
        statement = statement.where(MagicLinkToken.ip == filters["ip"])
    total = await session.scalar(statement)
    return int(total or 0)


async def get_usable_magic_link(
    session: AsyncSession, token_hash: str, now: datetime
) -> MagicLinkToken | None:
    return await session.scalar(
        select(MagicLinkToken)
        .where(MagicLinkToken.token_hash == token_hash)
        .where(MagicLinkToken.used_at.is_(None))
        .where(MagicLinkToken.expires_at > now)
    )


async def mark_magic_link_used(session: AsyncSession, token: MagicLinkToken, now: datetime) -> None:
    token.used_at = now
    await session.flush()


async def create_session(
    session: AsyncSession,
    user_id: int,
    token_hash: str,
    expires_at: datetime,
    ip: str | None,
    user_agent: str | None,
) -> AuthSession:
    auth_session = AuthSession(
        user_id=user_id,
        token_hash=token_hash,
        expires_at=expires_at,
        ip=ip,
        user_agent=user_agent,
    )
    session.add(auth_session)
    await session.flush()
    return auth_session


async def get_active_session(
    session: AsyncSession, token_hash: str, now: datetime
) -> AuthSession | None:
    return await session.scalar(
        select(AuthSession)
        .where(AuthSession.token_hash == token_hash)
        .where(AuthSession.revoked_at.is_(None))
        .where(AuthSession.expires_at > now)
    )


async def revoke_session(session: AsyncSession, token_hash: str, now: datetime) -> None:
    await session.execute(
        update(AuthSession)
        .where(AuthSession.token_hash == token_hash)
        .where(AuthSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )


def token_expiry(now: datetime, minutes: int) -> datetime:
    return now + timedelta(minutes=minutes)
