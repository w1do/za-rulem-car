from typing import Annotated

from fastapi import Depends, Request

from app.common.db import SessionDep
from app.common.errors import ForbiddenError, UnauthorizedError
from app.common.mail import Mailer
from app.common.settings import Settings
from app.modules.identity.enums import Role
from app.modules.identity.models import User
from app.modules.identity.service import auth as auth_service


def client_ip(request: Request) -> str | None:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else None


def request_token(request: Request, settings: Settings) -> str | None:
    header = request.headers.get("authorization")
    if header and header.lower().startswith("bearer "):
        return header[len("bearer ") :].strip()
    return request.cookies.get(settings.cookie_name)


def app_settings(request: Request) -> Settings:
    settings: Settings = request.app.state.settings
    return settings


def app_mailer(request: Request) -> Mailer:
    mailer: Mailer = request.app.state.mailer
    return mailer


SettingsDep = Annotated[Settings, Depends(app_settings)]
MailerDep = Annotated[Mailer, Depends(app_mailer)]
ClientIp = Annotated[str | None, Depends(client_ip)]


async def get_current_user(request: Request, session: SessionDep, settings: SettingsDep) -> User:
    token = request_token(request, settings)
    if not token:
        raise UnauthorizedError()
    user = await auth_service.resolve_session(session, token)
    if user is None:
        raise UnauthorizedError("Сессия истекла, войдите заново")
    return user


async def get_optional_user(
    request: Request, session: SessionDep, settings: SettingsDep
) -> User | None:
    token = request_token(request, settings)
    if not token:
        return None
    return await auth_service.resolve_session(session, token)


CurrentUser = Annotated[User, Depends(get_current_user)]
OptionalUser = Annotated[User | None, Depends(get_optional_user)]


def require_roles(*roles: Role) -> object:
    async def guard(user: CurrentUser) -> User:
        if not {item.role for item in user.roles} & set(roles):
            raise ForbiddenError("Недостаточно прав для этого действия")
        return user

    return guard


require_admin = require_roles(Role.admin)
AdminUser = Annotated[User, Depends(require_admin)]
