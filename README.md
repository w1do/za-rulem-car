# ZaRulem Marketplace

Маркетплейс заявок на доставку топлива и техпомощь для za-rulem.org: клиент бесплатно ставит
точку на карте и создаёт заявку, исполнитель покупает подписку, видит полные данные заявок
и откликается. Монетизация — подписки исполнителей, настраиваемая надбавка за срочность
и партнёрский контур (карточки партнёров, баннеры, партнёрские ссылки).

Деньги и CMS-контент живут на платформе backend.w1do.ru; всё, чего нет в её API (заявки,
отклики, подписки, споры, пользователи, роли), реализовано здесь.

Репозиторий содержит два независимых проекта:

| Каталог | Что это |
| --- | --- |
| `backend/` | FastAPI-монорепо с модулями домена, SQLAlchemy 2.0, Alembic, тесты |
| `frontend/` | SPA на React + TypeScript (карта, кабинеты, админка) |

## Стек

Python 3.12+, FastAPI, Pydantic v2 + pydantic-settings, SQLAlchemy 2.0 (async, asyncpg),
Alembic, PostgreSQL 16 + PostGIS 3.4, httpx, pytest + pytest-asyncio, ruff, mypy.

## Структура бэкенда

```
backend/
  app/
    main.py                 сборка FastAPI: роутеры, обработчики ошибок, lifespan
    common/                 настройки, БД, ошибки, деньги, пагинация, безопасность, зависимости
    modules/
      identity/             пользователи, роли client/executor/admin, magic-link, сессии, аудит
      requests/             заявки, отклики, статусы, отмены, споры, срочность
      executors/            профили исполнителей, верификация, подписка-гейт
      billing/              планы, подписки, checkout через backend.w1do.ru, вебхуки, надбавка
      partners/             партнёры, баннеры, партнёрские ссылки и показы
      admin/                админ-эндпоинты: статистика, модерация, справочники
  alembic/                  миграции; начальная создаёт все таблицы, PostGIS-колонки и GiST-индексы
  tests/                    поведенческие тесты через HTTP
```

Внутри модуля слои `api → service → repository → models`; модули общаются только через `service`.

## Быстрый старт (Docker)

```bash
cp .env.example .env          # секреты и адрес платёжного шлюза
docker compose up -d db       # PostgreSQL 16 + PostGIS
docker compose run --rm api alembic upgrade head
docker compose up -d api web
curl http://localhost:8000/healthz
open http://localhost:8080
open http://localhost:8000/api/docs
```

Если хост-порты 5432/8000/8080 заняты, поднимите стек на свободных:
`POSTGRES_HOST_PORT=55432 API_HOST_PORT=8100 WEB_HOST_PORT=8090 docker compose up -d --build`.

## Фронтенд-сервис

`frontend/Dockerfile` собирает SPA в два этапа: `node:22` выполняет `npm ci && npm run build`,
готовый `dist` копируется в `nginx:1.27-alpine`. `frontend/nginx.conf` раздаёт статику с
fallback на `index.html` для маршрутов React Router и проксирует `/api/` на сервис `api`,
поэтому браузер обращается к API same-origin без CORS.

Сервис `web` в `docker-compose.yml` публикует порт `8080`, ждёт здоровый `api` и сам имеет
healthcheck на `/healthz`. Зависимость от `api` держит порядок запуска: сначала база, затем
API, затем фронтенд.

## Локально без Docker

```bash
cd backend
uv venv .venv
uv pip install -e ".[dev]"
export DATABASE_URL=postgresql+asyncpg://zarulem:zarulem@localhost:5432/zarulem
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

Вход — по одноразовой ссылке на почту. Консольный mailer собирает письмо со ссылкой
`${MAGIC_LINK_BASE_URL}/auth/callback?token=...`; при `APP_ENV=dev` письмо печатается в лог,
в остальных окружениях логируются только факт отправки и адрес получателя — токен в логи
не попадает никогда. В базе токен лежит только хешем; для реальной доставки подключите свой
почтовый транспорт в `app/common/mail.py`.

## Основные эндпоинты

База — `/api/v1`, полная схема — `/api/docs`.

| Контур | Маршруты |
| --- | --- |
| Аутентификация | `POST /auth/magic-link`, `POST /auth/consume`, `POST /auth/logout`, `GET /auth/me` |
| Публичное | `GET /public/meta`, `GET/POST /public/requests`, `GET /public/requests/{id}`, `GET /public/partners/nearby`, `GET /public/partners/{slug}`, `GET /public/banners`, `GET /public/go/{link_id}` |
| Клиент | `GET /me/requests`, `GET /me/requests/{id}`, `POST /me/requests/{id}/cancel`, `GET /me/requests/{id}/responses`, `POST /me/responses/{id}/accept`, `POST /me/requests/{id}/urgency/checkout`, `POST /me/requests/{id}/disputes` |
| Исполнитель | `POST/PATCH/GET /executor/profile`, `POST /executor/verification`, `GET /executor/subscription`, `GET /executor/requests`, `POST /executor/requests/{id}/responses`, `DELETE /executor/responses/{id}` |
| Биллинг | `GET /billing/plans`, `POST /billing/subscriptions/checkout`, `POST /billing/webhooks/w1do` |
| Админка | `GET /admin/dashboard`, `GET /admin/requests`, `PATCH /admin/requests/{id}`, `POST /admin/requests/{id}/moderate`, `GET /admin/users`, `PATCH /admin/users/{id}`, `GET/POST /admin/plans`, `PATCH /admin/plans/{id}`, `GET/POST /admin/partners`, `PATCH /admin/partners/{id}`, `GET/POST /admin/banners`, `PATCH /admin/banners/{id}`, `GET/POST /admin/urgency-rules`, `GET /admin/disputes`, `PATCH /admin/disputes/{id}`, `POST /admin/executors/{id}/verify`, `POST /admin/subscriptions/manual` |

Ошибки — единый конверт `{"error": {"code", "message", "details"}}` с кодами
`unauthorized`, `forbidden`, `subscription_required`, `not_found`, `validation_failed`,
`conflict`, `rate_limited`, `internal`.

## Инварианты

- Деньги — только целые копейки, поля `*_minor`, валюта RUB.
- Подписка активируется только подтверждённым вебхуком шлюза или ручной активацией админа (аудит).
- Надбавка за срочность — версионируемые правила; в заявке хранится снимок
  (`urgency_rule_id`, `urgency_rule_version`, `urgency_amount_minor`), правка правила историю
  не переписывает.
- Публичная лента округляет координаты до двух знаков и не отдаёт контакты; полные данные —
  только верифицированному исполнителю с активной подпиской (403 → 402).
- Magic-link одноразовый, TTL 15 минут, хранится хеш; лимиты на почту и IP; ответ не раскрывает
  существование аккаунта.

## Интеграция с backend.w1do.ru

Клиент платёжного шлюза — `backend/app/modules/billing/service/w1do.py`:

- `POST /api/v1/pay/subscriptions` — оформление подписки (`X-Api-Key`, `Authorization: Bearer`,
  `Idempotency-Key`, тело `plan_code` + `return_url`);
- `POST /api/v1/pay/payments` — разовый платёж (надбавка за срочность), путь настраивается
  `W1DO_PAYMENTS_PATH`;
- вебхук шлюза принимается на `POST /billing/webhooks/w1do`: `X-Signature` — HMAC-SHA256
  от сырого тела с секретом `W1DO_WEBHOOK_SECRET`, повторная доставка идемпотентна;
- ретраи с backoff на 5xx и 429, таймауты из настроек.

## Проверки

```bash
cd backend
uv run ruff check .
uv run mypy app
uv run pytest -m "not integration" -q
uv run alembic upgrade head --sql >/dev/null
uv run python -c "from app.main import app; print(len(app.openapi()['paths']))"
```

Геопоиск проверяется на живом PostGIS и помечен маркером `integration` (по умолчанию исключён):

```bash
export ZARULEM_INTEGRATION_DATABASE_URL=postgresql+asyncpg://zarulem:zarulem@localhost:5432/zarulem
uv run pytest -m integration -q
```

Через `make` те же проверки: `make lint`, `make test`, `make migrate`, `make dev`.

## CI/CD

`.gitlab-ci.yml` — три стадии:

1. `check` — две параллельные джобы: бэкенд (`uv sync --frozen --extra dev`, затем `ruff`,
   `mypy`, `pytest`, кэш uv по `backend/uv.lock`) на любом бранче и фронтенд (`npm ci`,
   `tsc --noEmit`, `eslint`, `vite build`, кэш npm по `frontend/package-lock.json`)
   на merge request и `main`;
2. `build` — docker-образ `api` с тегами `:$CI_COMMIT_SHORT_SHA` и `:main` в GitLab Registry,
   только `main`;
3. `deploy` — `curl` на webhook Dokploy (`DOKPLOY_WEBHOOK_URL`), только `main`.

Обе части проверяются до сборки: пайплайн валит merge request и push в `main`, если ломается
контракт на любой стороне. Лимит пайплайна — 10 минут, оба check-джоба ограничены 8 минутами
и идут параллельно.

Обязательные CI-переменные: `CI_REGISTRY_*` (даются GitLab), `DOKPLOY_WEBHOOK_URL`.
