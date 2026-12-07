from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ForbiddenError, RateLimitedError, UnauthorizedError
from app.common.mail import Mailer
from app.common.security import generate_token, hash_token
from app.common.settings import Settings
from app.modules.identity.enums import Role
from app.modules.identity.models import User
from app.modules.identity.repository import tokens as tokens_repo
from app.modules.identity.repository import users as users_repo


@dataclass(frozen=True)
class IssuedSession:
    user: User
    access_token: str
    expires_in: int


def utcnow() -> datetime:
    return datetime.now(UTC)


async def request_magic_link(
    session: AsyncSession, settings: Settings, mailer: Mailer, email: str, ip: str | None
) -> int:
    normalized = users_repo.normalize_email(email)
    window_start = utcnow() - timedelta(hours=1)
    if await tokens_repo.count_magic_links(session, window_start, email=normalized) >= (
        settings.magic_link_per_email_per_hour
    ):
        raise RateLimitedError("Слишком много запросов на вход, попробуйте позже")
    if ip and await tokens_repo.count_magic_links(session, window_start, ip=ip) >= (
        settings.magic_link_per_ip_per_hour
    ):
        raise RateLimitedError("Слишком много запросов на вход, попробуйте позже")

    raw_token = generate_token()
    expires_at = utcnow() + timedelta(minutes=settings.magic_link_ttl_minutes)
    await tokens_repo.create_magic_link(session, normalized, hash_token(raw_token), expires_at, ip)
    await mailer.send_magic_link(normalized, raw_token, settings.magic_link_ttl_minutes)
    return settings.magic_link_ttl_minutes * 60


async def consume_magic_link(
    session: AsyncSession,
    settings: Settings,
    raw_token: str,
    ip: str | None,
    user_agent: str | None,
) -> IssuedSession:
    now = utcnow()
    magic_link = await tokens_repo.get_usable_magic_link(session, hash_token(raw_token), now)
    if magic_link is None:
        raise UnauthorizedError("Ссылка недействительна или уже использована, запросите новую")
    await tokens_repo.mark_magic_link_used(session, magic_link, now)

    user = await users_repo.get_by_email(session, magic_link.email)
    if user is None:
        user = await users_repo.create(session, magic_link.email)
    if not user.is_active:
        raise ForbiddenError("Аккаунт заблокирован")
    if user.email_verified_at is None:
        user.email_verified_at = now
    users_repo.add_role(user, Role.client)
    if user.email in settings.admin_email_list:
        users_repo.add_role(user, Role.admin)

    access_token = generate_token()
    expires_at = now + timedelta(hours=settings.session_ttl_hours)
    await tokens_repo.create_session(
        session, user.id, hash_token(access_token), expires_at, ip, user_agent
    )
    await session.flush()
    return IssuedSession(
        user=user, access_token=access_token, expires_in=settings.session_ttl_seconds
    )


async def resolve_session(session: AsyncSession, raw_token: str) -> User | None:
    auth_session = await tokens_repo.get_active_session(session, hash_token(raw_token), utcnow())
    if auth_session is None:
        return None
    user = await users_repo.get_by_id(session, auth_session.user_id)
    if user is None or not user.is_active:
        return None
    return user


async def logout(session: AsyncSession, raw_token: str) -> None:
    await tokens_repo.revoke_session(session, hash_token(raw_token), utcnow())
