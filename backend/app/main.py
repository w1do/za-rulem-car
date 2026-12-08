from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncEngine

from app.common.db import create_engine, create_session_factory
from app.common.errors import register_error_handlers
from app.common.logging import configure_logging
from app.common.mail import Mailer
from app.common.settings import Settings, get_settings
from app.modules.admin.api.router import router as admin_router
from app.modules.billing.api.router import router as billing_router
from app.modules.billing.service.w1do import W1doGateway
from app.modules.executors.api.me import router as executor_me_router
from app.modules.executors.api.public import router as public_executors_router
from app.modules.executors.api.router import router as executor_router
from app.modules.identity.api.router import router as identity_router
from app.modules.partners.api.public import router as partners_router
from app.modules.requests.api.me import router as client_router
from app.modules.requests.api.public import router as public_requests_router

API_DESCRIPTION = """
API маркетплейса заявок на доставку топлива и техпомощь для za-rulem.org.

* Публичные маршруты `/public/*` работают без входа: карта заявок, партнёры, баннеры,
  каталог исполнителей.
* Вход — одноразовая ссылка на почту, затем `Authorization: Bearer` или httpOnly-cookie.
* Полные данные заявок доступны только верифицированному исполнителю с активной подпиской.
* Деньги — целые копейки в полях `*_minor`; подписка активируется только подтверждённым
  вебхуком платёжного шлюза.
"""

OPENAPI_TAGS = [
    {"name": "Аутентификация", "description": "Вход по одноразовой ссылке и сессии"},
    {"name": "Публичные заявки", "description": "Карта заявок и создание заявки без входа"},
    {"name": "Партнёры и реклама", "description": "Карточки партнёров, баннеры, переходы"},
    {"name": "Публичный каталог исполнителей", "description": "Каталог и карточка исполнителя"},
    {"name": "Кабинет клиента", "description": "Свои заявки, отклики, срочность, споры"},
    {"name": "Кабинет исполнителя", "description": "Профиль, верификация, лента, отклики"},
    {"name": "Тарифы и оплата", "description": "Планы, checkout подписки, вебхуки шлюза"},
    {"name": "Админка", "description": "Статистика, модерация, справочники и споры"},
]


def create_app(settings: Settings | None = None) -> FastAPI:
    resolved = settings or get_settings()

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        configure_logging(resolved.log_level)
        engine: AsyncEngine = create_engine(resolved)
        application.state.engine = engine
        application.state.session_factory = create_session_factory(engine)
        application.state.mailer = Mailer(resolved)
        application.state.payments_gateway = W1doGateway(resolved)
        try:
            yield
        finally:
            await engine.dispose()

    application = FastAPI(
        title="ZaRulem Marketplace API",
        version=resolved.app_version,
        description=API_DESCRIPTION,
        openapi_tags=OPENAPI_TAGS,
        openapi_url="/api/openapi.json",
        docs_url="/api/docs",
        redoc_url=None,
        lifespan=lifespan,
    )
    application.state.settings = resolved

    application.add_middleware(
        CORSMiddleware,
        allow_origins=resolved.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(application)

    for router in (
        identity_router,
        public_requests_router,
        partners_router,
        public_executors_router,
        client_router,
        executor_router,
        executor_me_router,
        billing_router,
        admin_router,
    ):
        application.include_router(router, prefix=resolved.api_prefix)

    @application.get("/healthz", include_in_schema=False)
    async def healthz() -> dict[str, str]:
        return {"status": "ok"}

    return application


app = create_app()
