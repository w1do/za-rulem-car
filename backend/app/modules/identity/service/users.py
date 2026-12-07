from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import NotFoundError
from app.common.pagination import PageParams
from app.modules.identity.enums import Role
from app.modules.identity.models import User
from app.modules.identity.repository import audit as audit_repo
from app.modules.identity.repository import users as users_repo


async def get_user(session: AsyncSession, user_id: int) -> User:
    user = await users_repo.get_by_id(session, user_id)
    if user is None:
        raise NotFoundError("Пользователь не найден")
    return user


async def ensure_role(session: AsyncSession, user_id: int, role: Role) -> None:
    user = await get_user(session, user_id)
    users_repo.add_role(user, role)
    await session.flush()


async def has_role(user: User, role: Role) -> bool:
    return any(item.role == role for item in user.roles)


async def search(
    session: AsyncSession, q: str | None, role: Role | None, params: PageParams
) -> tuple[list[User], int]:
    return await users_repo.search(session, q, role, params)


async def update_by_admin(
    session: AsyncSession,
    actor: User,
    user_id: int,
    *,
    is_active: bool | None,
    roles: list[Role] | None,
    ip: str | None,
) -> User:
    user = await get_user(session, user_id)
    if is_active is not None:
        user.is_active = is_active
    if roles is not None:
        users_repo.replace_roles(user, roles)
    await session.flush()
    await audit_repo.record(
        session,
        actor=actor,
        action="user.update",
        entity_type="user",
        entity_id=user.id,
        payload={
            "is_active": user.is_active,
            "roles": [item.value for item in user.role_values],
        },
        ip=ip,
    )
    return user


async def emails_by_ids(session: AsyncSession, user_ids: list[int]) -> dict[int, str]:
    return await users_repo.emails_by_ids(session, user_ids)
