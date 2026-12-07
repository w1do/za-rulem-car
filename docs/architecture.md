# Архитектура ZaRulem Marketplace

## 1. Карта репозитория

| Путь | Что внутри |
| --- | --- |
| `backend/` | FastAPI-монорепо: `app/` (модули), `alembic/` (миграции), `tests/`, `pyproject.toml` |
| `frontend/` | SPA React + TypeScript (Vite), `src/` по FSD, `nginx.conf` |
| `openspec/changes/marketpleis-…-adminka-31/` | proposal, design, spec delta, tasks |
| `docs/` | эта схема и runbook |
| `docker-compose.yml` | `db` (postgis/postgis:16-3.4), `api`, `web` |
| `.gitlab-ci.yml` | стадии `check` → `build` → `deploy` |
| `.env.example` | все переменные окружения бэкенда |

Сборки независимы: бэкенд ставится через `uv`, фронт — через `npm`. В рантайме браузер ходит в API same-origin: `frontend/nginx.conf` проксирует `/api/` на сервис `api`, поэтому CORS нужен только при локальной разработке (`WEB_ORIGIN=http://localhost:5173`).

## 2. Бэкенд: модули и слои

`backend/app/main.py` собирает приложение: роутеры, обработчики ошибок (`app/common/errors.py`), CORS, lifespan с engine, фабрикой сессий, `Mailer` и `W1doGateway`. Внутри модуля слои `api → service → repository → models`: `api/` — роутер и Pydantic-схемы, `service/` — правила и проверки, `repository/` — запросы, `models.py` — таблицы; точка входа модуля — `api/router.py`.

| Модуль | Таблицы | Ответственность |
| --- | --- | --- |
| `identity` | `users`, `user_roles`, `auth_sessions`, `magic_link_tokens`, `audit_log` | вход по ссылке, сессии, роли client/executor/admin, аудит |
| `requests` | `service_requests`, `responses`, `disputes`, `dispute_events` | заявки, отклики, статусы, отмены, споры, снимок надбавки |
| `executors` | `executor_profiles` | профиль исполнителя, верификация, гейт ленты, уведомления |
| `billing` | `plans`, `subscriptions`, `payments`, `payment_webhook_events`, `urgency_rules` | checkout, вебхуки, ручная активация, версии надбавки, статистика |
| `partners` | `partners`, `partner_links`, `link_clicks`, `banners`, `ad_impressions` | карточки партнёров, ссылки, баннеры, показы и переходы |
| `admin` | — | только `/admin/*`: дашборд, модерация, справочники, споры, ручная подписка |
| `common` | — | настройки, БД, зависимости, ошибки, деньги, пагинация, HMAC/sha256, mailer |

`admin` вызывает сервисы других модулей, собственных таблиц не имеет. Деньги — целые копейки в полях `*_minor` (`app/common/money.py`), валюта `RUB`.

## 3. Фронтенд по FSD

| Слой | Содержимое |
| --- | --- |
| `app/` | маршруты (`routing/router.tsx`), guards `RequireAuth`/`RequireAdmin`, `PublicLayout`, `QueryProvider`, тема в `styles/globals.css` (тёмные HSL-токены с оранжевым `--primary`) |
| `pages/` | 18 экранов: карта, вход и callback, 2 экрана клиента, 3 исполнителя, 8 админки, `access-denied`, `not-found` |
| `widgets/` | `requests-map` (react-leaflet, кластеризация в `model/cluster-requests.ts`, грузится через `lazy`), `admin-shell`, `cabinet-shell`, панели админки, `nearby-partners`, `promo-banners` |
| `features/` | мутации админ-форм (партнёры, баннеры, планы, правила, пользователи) и вход по ссылке |
| `entities/` | `api/` + `model/` (хуки TanStack Query) + `ui/` по доменам: request, response, executor, plan, catalog, admin, session |
| `shared/` | `api/client.ts` (fetch, `credentials: include`, Bearer, разбор конверта ошибок в `ApiError`), UI-кит на Radix, `config/routes.ts`, `lib/` |

Импорты — по алиасу `@/` → `src/` (`vite.config.ts`). Типы API написаны вручную в `shared/api/types/`; генерация из OpenAPI не подключена.

## 4. Сквозной сценарий

```
клиент            API                         БД                    исполнитель/админ
POST /public/requests ──► requests.create_public_request
                           ├─ inside_area (SERVICE_AREA_*)
                           ├─ urgency.active_rule ──► urgency_rules (снимок в заявку)
                           └─ INSERT service_requests (published_at, moderation pending)
GET /public/requests  ──► округление координат до 2 знаков, is_masked=true
GET /executor/requests ──► 403 (нет верификации) → 402 (нет подписки) → полные данные
POST /executor/requests/{id}/responses ──► responses (status pending), заявка has_responses
POST /me/responses/{id}/accept ──► response accepted, остальные rejected, заявка accepted
GET /admin/dashboard ──► сводка заявок, откликов, подписок, платежей, рекламы
```

1. Заявка создаётся без входа (`OptionalUser`), поэтому владельцем может быть и гость: `owned_by` сравнивает `client_user_id` или `contact_email` с почтой сессии.
2. Срочность с ненулевой надбавкой переводит заявку в `pending_payment` и не публикует её до оплаты; остальные публикуются сразу (`create_public_request`).
3. Маскирование — только на выдаче: `PublicRequestItem.from_request` округляет координаты (`round_coordinate`) и не отдаёт контакт; полные данные — `ExecutorRequestItem` после гейта.
4. Гейт исполнителя (`executors/service/feed.py`): сначала `profiles.require_verified` (403), затем `subscriptions.require_active` (402).

## 5. Снимок надбавки за срочность

Правило живёт в `urgency_rules`: `version`, `amounts` (jsonb по уровням), `valid_from`/`valid_to`, `is_active`. Новое правило (`POST /admin/urgency-rules`) закрывает предыдущее (`valid_to`, `is_active = false`) и создаёт версию `+1`; аудит — `urgency_rule.create`.

Снимок пишется в заявку при создании (`backend/app/modules/requests/models.py`):

- `urgency_rule_id` — ссылка на правило, `ON DELETE SET NULL`;
- `urgency_rule_version` — номер версии на момент создания;
- `urgency_amount_minor` — сумма в копейках, `standard` всегда 0.

Правка правила историю не переписывает: `urgency.amount_for` применяется только к новым заявкам, старые показывают сохранённую сумму. Статус оплаты надбавки — `urgency_payment_status` (`not_required`/`pending`/`paid`).

## 6. magic-link и сессии

- `POST /auth/magic-link` — генерирует `secrets.token_urlsafe(32)`, в БД кладёт только `sha256`-хеш, TTL 15 минут; лимиты `MAGIC_LINK_PER_EMAIL_PER_HOUR` (3) и `MAGIC_LINK_PER_IP_PER_HOUR` (10) дают 429. Ответ одинаков для новых и существующих адресов.
- `POST /auth/consume` — принимает токен, помечает `used_at` (повтор и просрочка → 401), при первом входе создаёт `users`, выдаёт роль `client`, а для адресов из `ADMIN_EMAILS` — `admin`. Ставит httpOnly-cookie `COOKIE_NAME` (`samesite=lax`, `secure` по `COOKIE_SECURE`) и возвращает access-токен на `SESSION_TTL_HOURS` (168 ч).
- Сессии — таблица `auth_sessions` с хешем токена; чтение сессии — `deps.get_current_user` (Bearer или cookie), отзыв — `POST /auth/logout`.
- Фронт хранит токен в памяти модуля (`shared/api/client.ts`) и дополнительно шлёт cookie, поэтому перезагрузка страницы восстанавливает сессию через `GET /auth/me`.
- `app/common/mail.py` только логирует факт письма (адрес и TTL), токен в лог не пишет. `MAGIC_LINK_BASE_URL` объявлен в настройках и `.env.example`, но нигде не используется, а маршрут приёма токена на фронте — `/auth/callback`, не `/auth/magic`: при подключении реальной отправки письма это надо согласовать.

## 7. Интеграция с backend.w1do.ru

**Подтверждено кодом** (`backend/app/modules/billing/service/w1do.py`, `webhooks.py`):

- заголовки `X-Api-Key`, `Idempotency-Key`, опционально `Authorization: Bearer` с `W1DO_VISITOR_TOKEN`;
- подписка: `POST /api/v1/pay/subscriptions` (путь зашит в клиенте), тело `plan_code` + `return_url`;
- разовый платёж надбавки: `POST` на `W1DO_PAYMENTS_PATH`, тело `amount_minor`, `currency`, `description`, `return_url`, `metadata`;
- ответ разворачивается из `data` или `payment`, нужен `id` платёжного шлюза и `redirect_url`;
- ретраи `W1DO_MAX_RETRIES` с экспоненциальным backoff, `Retry-After` до 30 с, таймаут `W1DO_TIMEOUT_SECONDS`; 429 и 5xx ретраятся, прочие 4xx сразу дают 502;
- наш вебхук — `POST /billing/webhooks/w1do`, подпись `X-Signature`: HMAC-SHA256 от сырого тела с `W1DO_WEBHOOK_SECRET` (допускается префикс `sha256=`), разбор — `WebhookPayload`;
- событие идемпотентно по паре (`provider`, `event_id`) в `payment_webhook_events`; `succeeded`/`paid`/`success` активируют подписку, `failed`/`canceled` меняют статус платежа.

**Предположено, требует сверки с документацией платформы:** наличие и контракт `POST /api/v1/pay/subscriptions`, обёртка ответа в `data`/`payment`, имена полей вебхука (`event`, `event_id`, `payment.status`, `metadata.*`), набор статусов и то, что платформа присылает `X-Signature` именно в таком виде.

**Открытый вопрос:** привязка подписки к visitor платформы. Сейчас в запросах используется один сервисный `W1DO_VISITOR_TOKEN`, поэтому не подтверждено, что платформа различает исполнителей и умеет сопоставить оплату с нашим `metadata.user_id`.

## 8. Коды ошибок

Единый конверт `{"error": {"code", "message", "details"}}` (`app/common/errors.py`). `details` у 422 — список `{field, message}`.

| HTTP | code | Когда отдаётся |
| --- | --- | --- |
| 401 | `unauthorized` | нет/истёк токен или cookie (`deps.get_current_user`), magic-link использован или просрочен (`auth.consume_magic_link`), неверная подпись вебхука (`webhooks.handle`), чужой доступ к `/auth/me`, `/me/*`, `/executor/*` |
| 402 | `subscription_required` | `GET /executor/requests` и `POST /executor/requests/{id}/responses` без активной подписки (`subscriptions.require_active`) |
| 403 | `forbidden` | роль не входит в требуемые (`require_roles`, весь `/admin/*`), верификация не одобрена (`profiles.require_verified`), аккаунт заблокирован (`is_active = false`) |
| 404 | `not_found` | заявка не опубликована или отклонена, чужая заявка/отклик (`get_owned`, `get_visible`), платёж из вебхука не найден, нет тарифа, партнёра или профиля |
| 409 | `conflict` | повторный checkout того же активного тарифа, повторный отклик, отклик на свою или закрытую заявку, профиль уже создан, надбавка не требуется (`amount_minor <= 0`) |
| 422 | `validation_failed` | ошибки Pydantic-схем, точка вне `SERVICE_AREA_*`, битый `bbox`, радиус вне 1–500 км, суммы вне лимита, отсутствующий или длинный `Idempotency-Key`, `months` вне 1–36, неизвестный статус в вебхуке |
| 429 | `rate_limited` | превышен лимит magic-link на почту или IP |
| 500 / 502 | `internal` | необработанное исключение; сбой шлюза (`UpstreamError`, текст причины уходит в `message`) |

## 9. Связанные документы

- [README](../README.md) — стек, быстрый старт, эндпоинты, инварианты, CI/CD; [runbook](runbook.md) — локальный запуск, переменные окружения, ручная подписка, повтор вебхука, разбор 402/403, аудит.
- [tasks](../openspec/changes/marketpleis-topliva-i-tekhpomoshchi-fastapi-monorepo-adminka-31/tasks.md) — что закрыто и что осталось в v1.
