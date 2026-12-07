# Runbook: локальный запуск и разбор инцидентов

Нужно: Python 3.12+ и `uv` (`backend/pyproject.toml`, `uv.lock`), Docker с compose (база, api, web), для фронта локально — Node 22 и npm.

## 1. Запуск через Docker

```bash
cp .env.example .env            # перед реальными платежами заполнить W1DO_*
docker compose up -d db         # postgis/postgis:16-3.4, healthcheck pg_isready
docker compose run --rm api alembic upgrade head
docker compose up -d api web
curl -s localhost:8000/healthz  # {"status":"ok"}
open http://localhost:8080      # SPA через nginx → api
open http://localhost:8000/api/docs
```

`api` стартует только после здоровой БД, `web` — после `/healthz` api; порт SPA — 8080, API — 8000.

Если 5432/8000/8080 на хосте заняты, поднимите стек на свободных портах:
`POSTGRES_HOST_PORT=55432 API_HOST_PORT=8100 WEB_HOST_PORT=8090 docker compose up -d --build`.

## 2. Локально без Docker

```bash
cd backend
uv sync --frozen --extra dev    # `dev` — optional-dependencies: pytest, ruff, mypy
export DATABASE_URL=postgresql+asyncpg://zarulem:zarulem@localhost:5432/zarulem
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

`app/common/settings.py` читает `.env` из корня и из `backend/`. То же через `make dev`, `make test`, `make lint`, `make migrate`. Фронт: `cd frontend && npm ci && npm run dev` — Vite проксирует `/api` на `VITE_PROXY_TARGET` (по умолчанию `http://localhost:8000`), браузер работает same-origin.

## 3. Миграции и начальные данные

- `alembic upgrade head` применяет `0001_marketplace` и `0002_plan_description`; `0001` включает PostGIS, создаёт все таблицы из `Base.metadata`, триггеры `zr_sync_location_*` и GiST-индексы по `location` для `service_requests`, `executor_profiles`, `partners`.
- Отдельного seed-скрипта нет. `0001` вставляет тарифы `start` (1 990 ₽/мес) и `pro` (3 990 ₽/мес) и правило надбавки v1: `urgent` 500 ₽, `critical` 1 500 ₽.
- Роль `admin` появляется при первом входе: адрес из `ADMIN_EMAILS` получает её в `consume_magic_link`.
- Откат для чистой локальной пересборки: `uv run alembic downgrade base` (удаляет все таблицы).

## 4. Переменные окружения

Значения и назначение — `.env.example`; читаются в `app/common/settings.py`.

| Переменная | Назначение |
| --- | --- |
| `APP_ENV`, `APP_NAME`, `PUBLIC_BASE_URL` | объявлены в настройках, кодом не используются |
| `API_PREFIX`, `WEB_ORIGIN` | префикс маршрутов `/api/v1` и единственный CORS-origin фронта |
| `POSTGRES_USER`, `_PASSWORD`, `_DB` | реквизиты контейнера `db`; из них compose собирает `DATABASE_URL` |
| `DATABASE_URL` | DSN asyncpg; при локальном запуске ведёт на localhost |
| `COOKIE_NAME`, `COOKIE_SECURE` | имя сессионной cookie и флаг `secure` (в проде — `true`) |
| `SESSION_TTL_HOURS` | срок жизни сессии, 168 ч |
| `MAGIC_LINK_TTL_MINUTES` | TTL ссылки входа, 15 мин |
| `MAGIC_LINK_BASE_URL` | объявлен, но не используется: mailer ссылку не формирует |
| `MAGIC_LINK_PER_EMAIL_PER_HOUR`, `_PER_IP_PER_HOUR` | лимиты запроса ссылки (3 и 10), превышение — 429 |
| `ADMIN_EMAILS` | адреса, получающие роль admin при входе |
| `CITIES` | города в `GET /public/meta` |
| `SERVICE_AREA_MIN/MAX_LAT`, `_LON` | прямоугольник зоны обслуживания; вне него — 422 |
| `RESPONSE_DEADLINE_MINUTES` | порог просрочки заявки без отклика в админских фильтрах |
| `IP_HASH_SALT` | соль хеша IP при учёте показов и переходов |
| `W1DO_BASE_URL`, `W1DO_API_KEY`, `W1DO_VISITOR_TOKEN` | адрес платформы, `X-Api-Key` и Bearer сервисного visitor; без ключа — 502 |
| `W1DO_RETURN_URL`, `W1DO_PAYMENTS_PATH` | возврат после оплаты и путь разового платежа |
| `W1DO_TIMEOUT_SECONDS`, `W1DO_MAX_RETRIES` | таймаут и число ретраев на 429/5xx |
| `W1DO_WEBHOOK_SECRET` | секрет HMAC-SHA256 для `X-Signature` входящего вебхука |

## 5. Выдать подписку вручную при сбое шлюза

1. Найти пользователя: `GET /admin/users?q=<почта>` с админским токеном (в админке — «Пользователи» → подписка).
2. Вызвать ручную активацию:

```bash
curl -s -X POST localhost:8000/api/v1/admin/subscriptions/manual \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"user_id": 12, "plan_code": "start", "months": 1}'
```

Ответ — `user_id`, `plan_code`, `status`, `started_at`, `expires_at`. Срок 1–36 месяцев; активная подписка продлевается на этот срок, новая получает `source = manual`, в `audit_log` пишется `subscription.manual_activate` с администратором и новым сроком. Проверка — `GET /executor/subscription` от имени исполнителя.

## 6. Повторить вебхук

Подпись считается от сырого тела, поэтому тело нужно сохранить как есть:

```bash
BODY='{"event":"payment.succeeded","event_id":"evt-1","payment":{"id":"pay_1","status":"succeeded","amount_minor":199000,"currency":"RUB"},"metadata":{"payment_id":7}}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$W1DO_WEBHOOK_SECRET" | awk '{print $2}')
curl -s -X POST localhost:8000/api/v1/billing/webhooks/w1do \
  -H "X-Signature: $SIG" -H 'Content-Type: application/json' -d "$BODY"
```

Повтор с тем же `event_id` отвечает `{"received": false}` и ничего не меняет — событие уже в `payment_webhook_events`; если платёж уже `succeeded`, ответ тоже `received: false`. Чтобы применить событие заново после исправления данных, отправьте то же тело с новым `event_id`. 404 означает, что платёж не найден: сверьте `metadata.payment_id` и `payment.id` с `payments.id` / `payments.provider_payment_id`.

## 7. Проверить дашборд

`GET /admin/dashboard?from=2026-12-01&to=2026-12-31` (по умолчанию 30 дней): заявки — всего, новые, просроченные, горячие; отклики — всего и принятые; подписки — активные, новые, сумма платежей; партнёры — показы и переходы; серия по дням. Фронт — `/admin`; без роли admin отдаётся `access-denied`. Просрочка считается по `RESPONSE_DEADLINE_MINUTES`, горячие — срочные плюс просроченные.

Границы периода по умолчанию и дни в `series` считаются в таймзоне `TIMEZONE` (по умолчанию `Europe/Moscow`), поэтому ночные заявки попадают в свой календарный день, а не в соседний UTC.

## 8. Что делать при 402/403 у исполнителя

Гейт ленты (`executors/service/feed.py`) проверяет по порядку верификацию, затем подписку.

- **403 `forbidden`** — профиля нет или `verification_status != approved`: смотреть `GET /executor/profile`, одобрить `POST /admin/executors/{user_id}/verify` с `{"approved": true}` (отказ — с `reason`).
- **402 `subscription_required`** — активной подписки нет или истекла: `GET /executor/subscription`, затем ручная выдача (раздел 5) либо checkout с `Idempotency-Key`.
- **403 на `/admin/*`** — у аккаунта нет роли admin: почты не было в `ADMIN_EMAILS` на момент входа, нужен повторный вход.
- **422 на отклике** — поля не прошли схему; список полей лежит в `error.details`.

## 9. Аудит и журналы

Таблица `audit_log`: `actor_user_id`/`actor_email`, `action`, `entity_type`, `entity_id`, `payload`, `ip`, `created_at`. HTTP-эндпоинта чтения нет, смотреть SQL:

```bash
docker compose exec db psql -U zarulem -d zarulem -c \
  "select created_at, actor_email, action, entity_type, entity_id from audit_log order by id desc limit 20"
```

Пишутся: `subscription.manual_activate`, `urgency_rule.create`, `executor.verify`, `dispute.update`, `request.update`, `request.moderate`, `partner.create`/`partner.update`, `banner.create`/`banner.update`, `plan.create`/`plan.update`, `user.update`. Вебхуки — в `payment_webhook_events` (`event_id`, `event_type`, `payload`, `processed_at`). Письма никуда не уходят: `app/common/mail.py` пишет только строку в логгер `app.mail`.

## 10. Проверки перед коммитом

```bash
cd backend && uv run ruff check . && uv run mypy app && uv run pytest -m "not integration" -q
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

Геопоиск проверяется на живом PostGIS: `ZARULEM_INTEGRATION_DATABASE_URL=... uv run pytest -m integration -q`.
