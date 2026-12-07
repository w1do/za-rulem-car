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
docker compose up -d api
curl http://localhost:8000/healthz
open http://localhost:8000/api/docs
```

## Локально без Docker

```bash
cd backend
uv venv .venv
uv pip install -e ".[dev]"
export DATABASE_URL=postgresql+asyncpg://zarulem:zarulem@localhost:5432/zarulem
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

Вход — по одноразовой ссылке на почту. В dev-окружении ссылку из письма не прочитать из логов
(секреты не логируются): токен лежит в базе только хешем, поэтому для локальных сценариев
используйте тесты или подключите свой почтовый транспорт в `app/common/mail.py`.

## Основные эндпоинты

База — `/api/v1`, полная схема — `/api/docs`.

| Контур | Маршруты |
| --- | --- |
| Аутентификация | `POST /auth/magic-link`, `POST /auth/consume`, `POST /auth/logout`, `GET /auth/me` |
| Публичное | `GET /public/meta`, `GET/POST /public/requests`, `GET /public/requests/{id}`, `GET /public/partners/nearby`, `GET /public/partners/{slug}`, `GET /public/banners`, `GET /public/go/{link_id}` |
| Клиент | `GET /me/requests`, `POST /me/requests/{id}/cancel`, `GET /me/requests/{id}/responses`, `POST /me/responses/{id}/accept`, `POST /me/requests/{id}/urgency/checkout`, `POST /me/requests/{id}/disputes` |
| Исполнитель | `POST/GET /executor/profile`, `POST /executor/verification`, `GET /executor/subscription`, `GET /executor/requests`, `POST /executor/requests/{id}/responses`, `DELETE /executor/responses/{id}` |
| Биллинг | `GET /billing/plans`, `POST /billing/subscriptions/checkout`, `POST /billing/webhooks/w1do` |
| Админка | `GET /admin/dashboard`, `GET/PATCH /admin/requests`, `POST /admin/requests/{id}/moderate`, `GET/PATCH /admin/users`, `GET/POST/PATCH /admin/plans`, `/admin/partners`, `/admin/banners`, `/admin/urgency-rules`, `GET/PATCH /admin/disputes`, `POST /admin/executors/{id}/verify`, `POST /admin/subscriptions/manual` |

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

1. `check` — ruff, mypy, pytest (кэш uv по `backend/uv.lock`), любой бранч;
2. `build` — docker-образ `api` с тегами `:$CI_COMMIT_SHORT_SHA` и `:main` в GitLab Registry,
   только `main`;
3. `deploy` — `curl` на webhook Dokploy (`DOKPLOY_WEBHOOK_URL`), только `main`.

Обязательные CI-переменные: `CI_REGISTRY_*` (даются GitLab), `DOKPLOY_WEBHOOK_URL`.
