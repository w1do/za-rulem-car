from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.pagination import PageParams, fetch_page
from app.modules.identity.enums import Role
from app.modules.identity.models import User, UserRole


async def get_by_id(session: AsyncSession, user_id: int) -> User | None:
    return await session.get(User, user_id)


async def get_by_email(session: AsyncSession, email: str) -> User | None:
    return await session.scalar(select(User).where(User.email == email))


async def create(session: AsyncSession, email: str) -> User:
    user = User(email=email, roles=[])
    session.add(user)
    await session.flush()
    return user


def add_role(user: User, role: Role) -> None:
    if any(item.role == role for item in user.roles):
        return
    user.roles.append(UserRole(role=role))


def replace_roles(user: User, roles: list[Role]) -> None:
    desired = set(roles)
    user.roles = [item for item in user.roles if item.role in desired]
    present = {item.role for item in user.roles}
    for role in sorted(desired - present, key=lambda item: item.value):
        user.roles.append(UserRole(role=role))


def _filtered_statement(q: str | None, role: Role | None) -> Select[tuple[User]]:
    statement: Select[tuple[User]] = select(User)
    if q:
        statement = statement.where(func.lower(User.email).like(f"%{q.strip().lower()}%"))
    if role is not None:
        statement = statement.where(User.roles.any(UserRole.role == role))
    return statement


async def search(
    session: AsyncSession, q: str | None, role: Role | None, params: PageParams
) -> tuple[list[User], int]:
    statement = _filtered_statement(q, role).order_by(User.created_at.desc(), User.id.desc())
    return await fetch_page(session, statement, params)


async def emails_by_ids(session: AsyncSession, user_ids: list[int]) -> dict[int, str]:
    if not user_ids:
        return {}
    rows = await session.execute(select(User.id, User.email).where(User.id.in_(user_ids)))
    return {row.id: row.email for row in rows}


def normalize_email(email: str) -> str:
    return email.strip().lower()
