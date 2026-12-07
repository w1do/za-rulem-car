from fastapi import APIRouter, Request, Response, status

from app.common.db import SessionDep
from app.common.deps import (
    ClientIp,
    CurrentUser,
    MailerDep,
    SettingsDep,
    client_ip,
    request_token,
)
from app.common.errors import error_responses
from app.modules.identity.api.schemas import (
    ConsumeMagicLinkRequest,
    MagicLinkRequest,
    MagicLinkSent,
    MeView,
    TokenResponse,
)
from app.modules.identity.service import auth as auth_service

router = APIRouter(prefix="/auth", tags=["Аутентификация"])


@router.post(
    "/magic-link",
    response_model=MagicLinkSent,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Запросить ссылку для входа",
    description=(
        "Отправляет одноразовую ссылку на почту. Ссылка живёт 15 минут и срабатывает "
        "один раз. Ответ одинаковый для существующих и новых адресов, чтобы нельзя было "
        "проверить наличие аккаунта. На адрес почты и на IP действует лимит запросов."
    ),
    responses=error_responses(422, 429),
)
async def request_magic_link(
    payload: MagicLinkRequest,
    session: SessionDep,
    settings: SettingsDep,
    mailer: MailerDep,
    ip: ClientIp,
) -> MagicLinkSent:
    ttl_seconds = await auth_service.request_magic_link(
        session, settings, mailer, str(payload.email), ip
    )
    return MagicLinkSent(sent=True, ttl_seconds=ttl_seconds)


@router.post(
    "/consume",
    response_model=TokenResponse,
    summary="Войти по ссылке из письма",
    description=(
        "Обменивает одноразовый токен из письма на сессию: возвращает access-токен "
        "и ставит httpOnly-cookie. Повторное использование или просроченная ссылка "
        "дают 401, тогда нужно запросить новую."
    ),
    responses=error_responses(401, 403, 422),
)
async def consume_magic_link(
    payload: ConsumeMagicLinkRequest,
    request: Request,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
) -> TokenResponse:
    issued = await auth_service.consume_magic_link(
        session,
        settings,
        payload.token,
        client_ip(request),
        request.headers.get("user-agent"),
    )
    response.set_cookie(
        key=settings.cookie_name,
        value=issued.access_token,
        max_age=issued.expires_in,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )
    return TokenResponse(access_token=issued.access_token, expires_in=issued.expires_in)


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Выйти из аккаунта",
    description="Отзывает текущую сессию и удаляет cookie. Повторный выход безопасен.",
    responses=error_responses(401),
)
async def logout(
    request: Request,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
) -> None:
    token = request_token(request, settings)
    if token:
        await auth_service.logout(session, token)
    response.delete_cookie(settings.cookie_name, path="/")


@router.get(
    "/me",
    response_model=MeView,
    summary="Текущий пользователь",
    description="Возвращает профиль текущей сессии, роли и признак подтверждённой почты.",
    responses=error_responses(401),
)
async def me(user: CurrentUser) -> MeView:
    return MeView.from_user(user)
