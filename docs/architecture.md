# Архитектура ZaRulem Marketplace

## 1. Карта репозитория

| Путь | Что внутри |
| --- | --- |
| `backend/` | FastAPI-монорепо: `app/` (модули), `alembic/` (миграции), `tests/`, `pyproject.toml` |
| `frontend/` | SPA React + TypeScript (Vite), `src/` по FSD, `nginx.conf` |
| `site/` | публичный сайт za-rulem.org на Astro 7 (`output: 'server'`, адаптер `@astrojs/node` standalone), React-острова, `public/media` |
| `openspec/changes/` | proposal, design, spec deltas и tasks обоих изменений (#31 и #41) |
| `docs/` | эта схема, `runbook.md`, `seo/` (реестр URL, семантика, контент-план) |
| `docker-compose.yml` | `db` (postgis/postgis:16-3.4), `api`, `web`, `site` |
| `.gitlab-ci.yml` | стадии `check` → `build` → `deploy`; джобы `check`, `check:frontend`, `check:site` |
| `.env` / `.env.example` | переменные бэкенда; `site/.env.example` — переменные сайта |

Сборки независимы: бэкенд ставится через `uv`, SPA и сайт — через `npm`. В рантайме браузер SPA ходит в API same-origin: `frontend/nginx.conf` проксирует `/api/` на сервис `api`. Сайт ходит в API двумя путями: SSR — напрямую по `API_BASE_URL`, браузерные острова — через свой same-origin прокси `/api/platform/**` (`site/src/lib/api/browser.ts`, `site/src/pages/api/platform/[...path].ts`), поэтому CORS нужен только для прямых запросов с других origin. Список origin бэкенда — `WEB_ORIGIN` плюс `EXTRA_WEB_ORIGINS` (`backend/app/common/settings.py`, по умолчанию `http://localhost:4321,http://127.0.0.1:4390,https://za-rulem.org`).

## 2. Бэкенд: модули и слои

`backend/app/main.py` собирает приложение: роутеры, обработчики ошибок (`app/common/errors.py`), CORS, lifespan с engine, фабрикой сессий, `Mailer` и `W1doGateway`. Внутри модуля слои `api → service → repository → models`: `api/` — роутер и Pydantic-схемы, `service/` — правила и проверки, `repository/` — запросы, `models.py` — таблицы; точка входа модуля — `api/router.py`.

| Модуль | Таблицы | Ответственность |
| --- | --- | --- |
| `identity` | `users`, `user_roles`, `auth_sessions`, `magic_link_tokens`, `audit_log` | вход по ссылке, сессии, роли client/executor/admin, аудит |
| `requests` | `service_requests`, `responses`, `disputes`, `dispute_events` | заявки, отклики, статусы, отмены, споры, снимок надбавки |
| `executors` | `executor_profiles` | профиль исполнителя, верификация, гейт ленты, уведомления, публичный каталог |
| `billing` | `plans`, `subscriptions`, `payments`, `payment_webhook_events`, `urgency_rules` | checkout, вебхуки, ручная активация, версии надбавки, статистика |
| `partners` | `partners`, `partner_links`, `link_clicks`, `banners`, `ad_impressions` | карточки партнёров, ссылки, баннеры, показы и переходы |
| `admin` | — | только `/admin/*`: дашборд, модерация, справочники, споры, ручная подписка, карточка исполнителя |
| `common` | — | настройки, БД, зависимости, ошибки, деньги, пагинация, HMAC/sha256, mailer |

`admin` вызывает сервисы других модулей, собственных таблиц не имеет. Деньги — целые копейки в полях `*_minor` (`app/common/money.py`), валюта `RUB`.

Публичный каталог: `GET /api/v1/public/executors` (`service_type`, `city`, `lat`/`lon`, `radius_km`, пагинация) и `GET /api/v1/public/executors/{id}` в `app/modules/executors/api/public.py`; фильтры и расстояние — `app/modules/executors/service/catalog.py`, телефон и почта в каталог не попадают. Поля каталога `city`, `is_available`, `rating`, `reviews_count` добавлены миграцией `0003_executor_catalog`.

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

## 4. Публичный сайт (Astro)

`site/` — отдельное приложение на Astro 7 (`astro.config.mjs`: `output: 'server'`, адаптер `@astrojs/node` в режиме `standalone`, React-интеграция, `trailingSlash: 'ignore'`, порт 4321). Данные двух природ: контент — CMS w1do, маркетплейс — наш FastAPI. Ни один источник не обязателен для запуска: без CMS страницы рендерятся пустыми, без `API_BASE_URL` каталог, заявки и кабинеты показывают экран «сервис не подключён».

| Слой | Содержимое |
| --- | --- |
| `lib/cms/` | типизированный клиент CMS w1do: `X-Api-Key`, конверт `{data, meta}`, `CmsError`/`CmsNotFoundError` (`error.code`, `trace_id`, `details`), таймаут, один ретрай 5xx, TTL-кэш в памяти (`cms/cache.ts`, `CMS_CACHE_TTL_SECONDS`); загрузчики страниц — `content.ts`, `load.ts`, `pages.ts`, `collections.ts`, `values.ts` |
| `lib/api/` | наш FastAPI: `server.ts` (SSR, абсолютная база `API_BASE_URL`, Bearer из cookie), `browser.ts` (острова, база `/api/platform`), `proxy.ts` (белый список методов и путей для прокси), `http.ts`/`client.ts`/`errors.ts` (конверт ошибок, `ApiError`, `details` 422), `catalog.ts`, `forms.ts`, `account.ts`, `cabinet.ts`, `types.ts` |
| `lib/indexability.ts` | один модуль решений для `<meta name="robots">` и sitemap: `isLegacyRegisteredPath`, `metaRobots`, `NOINDEX_FOLLOW`, предикаты по типам страниц (см. §6) |
| `lib/media/assets.ts` + `components/ui/MediaImage.astro` | реестр картинок: 24 файла в `site/public/media` (SVG из склада media-assets и `og-default.png`), ширина и высота известны до загрузки |
| `lib/routes.ts`, `middleware.ts`, `redirects.ts` | построение адресов, один 301 со слэш-формы и легаси-редиректы |
| `lib/sitemap.ts`, `sitemap-source.ts`, `legacy-registry.json` | сборка карты сайта (см. §6) |
| `lib/cms/content.ts` + `lib/home.ts` + `components/home/SectionRenderer.astro` | главная: состав и порядок секций из `home-sections` (`homeSectionPlan`), пустые секции в план не попадают |

Главная — hero плюс 15 секций из CMS: услуги двумя каруселями, города, помощь на трассе, как заказать, почему мы, цифры, безопасность, партнёры, кейсы, отзывы, блог, FAQ, CTA, футер-навигация. Один `h1`, JSON-LD `Organization` + `WebSite` + `FAQPage`, `og:image` по умолчанию — `site/public/media/og-default.png` (`media.openGraph.default`).

Острова (React): `ServicesCarousels` (`client:visible`), `MobileMenu` (`client:media="(max-width: 1180px)"`), `RequestForm` (`client:load`), `FuelDeliveryCalculator`, `SubscriptionCheckout`, `ContactForm` и чаты (`client:visible`). Остальное — SSR/статический Astro без гидратации: каталог, карточки, кабинеты, информационные страницы.

Карта сайта собирается только из реестра старых адресов и опубликованных записей CMS: `EXISTING_HUB_ROUTES` (16 статических хабов) + CMS + `legacy-registry.json` (1 866 путей), `sitemap-index.xml` → `sitemap-N.xml` по 5 000 URL, `robots.txt` ссылается на индекс. `noindex`-страницы в карту не попадают, адреса из 301 — тоже. Комбинации шаблонов (пары «топливо/сеть × город», «услуга × город», хабы веток услуг, городской каталог исполнителей) входят только при наличии адреса в реестре или поштучной записи `service-city`.

## 5. Интеграции

**CMS w1do (контент).** `CMS_BASE_URL` и `CMS_API_KEY` (заголовок `X-Api-Key`), публичный read-API отдаёт только `published`. Формат ответа — конверт `{data, meta}`; ошибки — `{error: {code, message, details, trace_id}}`. Кэш ответов в памяти процесса (`CMS_CACHE_TTL_SECONDS`, по умолчанию 300 с), таймаут `CMS_TIMEOUT_MS` (8000), один ретрай на 5xx. Связи коллекций хранятся слагами; их целостность проверяет `site/scripts/check-cms-integrity.ts` (`npm run check:cms`).

**Наш FastAPI (маркетплейс).** `API_BASE_URL` (например `http://127.0.0.1:8100`), таймаут `API_TIMEOUT_MS`. SSR-страницы берут токен из cookie `API_SESSION_COOKIE` (по умолчанию `zr_session`) и передают его в API заголовком `Authorization`; острова ходят на same-origin `/api/platform/**`, прокси проверяет метод и путь по белому списку (`site/src/lib/api/proxy.ts`) и сохраняет cookie first-party. CORS бэкенда расширен `EXTRA_WEB_ORIGINS`.

**Заявки.** `POST /api/leads` сайта (`site/src/pages/api/leads.ts`) проверяет тело по контракту формы (16 КБ тело, 8 КБ `details`, `source`, `phone`, honeypot) и отправляет его в платформу w1do: `POST ${W1DO_BASE_URL}/api/v1/leads` с `X-Api-Key`. Ответы: `201 {ok, id}` от платформы, `200` при заполненном honeypot (заявка гасится), `400`/`413` — тело, `422`/`429` — от платформы, `502`/`503` — платформа недоступна или не настроена. Ключ и адрес платформы живут только на сервере, ПДн и ключи не логируются.

**Cookie-сессия.** `/login` просит у API ссылку (`POST /auth/magic-link`), `/auth/consume` принимает токен, вызывает `POST /auth/consume` и кладёт `access_token` в httpOnly-cookie сайта (`site/src/pages/auth/consume.astro`), `/auth/logout` удаляет cookie и вызывает API. Отдельной регистрации нет: пользователь создаётся при первом входе. Bearer-токен в браузере не хранится.

**Старый бэкенд.** `LEGACY_API_ORIGIN` — адрес `api.za-rulem.org` для чата водителей. Он мёртв (404 на `/items/driver_chat_messages`), переменная пуста, поэтому чат и городские чаты — заглушка с `noindex, follow` и вне sitemap. Настройка живёт в `site/src/lib/legacy/config.ts`.

## 6. Индексируемость

Источника два: реестр старых адресов и CMS.

- **Реестр.** `docs/seo/url-registry-full.csv` (1 866 URL, выгрузка Вебмастера и старого sitemap) собирается в `site/src/lib/legacy-registry.json` скриптом `site/scripts/build-registry.ts` (запускается в `prebuild`). Реестр отвечает на вопрос «был ли адрес на старом сайте»: пары «топливо × город» и «сеть × город» индексируются только при наличии в реестре, тысячи сгенерированных комбинаций остаются `noindex, follow`.
- **CMS.** Опубликованные записи и страницы дают адреса и флаги (`seo_noindex`, `price_page_enabled`, `is_published`, `robots` города).

Правило одно: **`noindex`-страница не попадает в sitemap**. И `<meta name="robots">`, и `collectSitemapEntries` (`site/src/lib/sitemap.ts`) вызывают одни и те же функции из `site/src/lib/indexability.ts`: `isLegacyRegisteredPath`, `metaRobots`/`hasNoindexRobots`, `isCityHubIndexable`, `isAzsKindIndexable` (всегда `false`), `isServiceGroupIndexable` (реестр), `isCityDriversIndexable` (реестр), `isChatIndexable` (зависит от `LEGACY_API_ORIGIN`), `isFuelPricePageIndexable` (реестр + флаги записи), `isFuelCardPageIndexable`, `isRoadPageIndexable`, `isBlogPostIndexable`, `isBlogRoadPageIndexable`, `isCmsPageIndexable`; предикаты с данными конкретной записи живут рядом с этими данными: «услуга × город» — `isServiceCityIndexable` в `site/src/lib/catalog.ts`, пары «сеть × город» и бренд-хаб — `isFuelBrandCityIndexable`/`isFuelBrandHubIndexable` в `site/src/lib/fuel.ts`. Закрытая страница получает `noindex, follow`, открытая — `robots` из CMS.

Карта сайта: статические хабы из `EXISTING_HUB_ROUTES` (`/`, `/goroda`, `/ceny-na-benzin`, `/toplivnye-karty`, `/route`, `/blog`, `/voprosy`, `/partners`, `/queue`, `/drivers`, `/calculator`, `/contacts`, `/avtopomoshch`, `/azs`, `/chats`, `/chat` — последний только при живом чате); для каждого включённого города CMS — `/{city}/services`, `/{city}/ceny-na-benzin`, `/{city}/ochered-na-azs` и сам хаб `/{city}` (если `robots` города не `noindex`); по записям CMS — услуги, марки топлива, топливные карты и бренд-хабы, трассы, партнёры, кейсы, вопросы, посты блога, статьи «трасса» и информационные страницы. Комбинации входят только из реестра: пары «топливо × город» и «сеть × город», «услуга × город» (или запись `service-city`), хабы веток `/{city}/services/{group}` и `/{city}/drivers`; `/{city}/azs/{kind}` не индексируется никогда, `/{city}/chat-voditeley{,...}` — только при живом чате. Адреса, которые отдают 301 (`/{city}/queue`, `/{city}/calculator`, `/{city}/azs`, `/{city}/about`), в карту не входят.

## 7. Сквозной сценарий

```
клиент            API                         БД                    исполнитель/админ
POST /public/requests ──► requests.create_public_request
                           ├─ inside_area (SERVICE_AREA_*)
                           ├─ urgency.active_rule ──► urgency_rules (снимок в заявку)
                           └─ INSERT service_requests (published_at, moderation pending)
GET /public/requests  ──► округление координат до 2 знаков, is_masked=true
GET /public/executors ──► каталог: услуги, город, рейтинг, доступность, расстояние
GET /executor/requests ──► 403 (нет верификации) → 402 (нет подписки) → полные данные
POST /executor/requests/{id}/responses ──► responses (status pending), заявка has_responses
POST /me/responses/{id}/accept ──► response accepted, остальные rejected, заявка accepted
GET /admin/dashboard ──► сводка заявок, откликов, подписок, платежей, рекламы
```

1. Заявка создаётся без входа (`OptionalUser`), поэтому владельцем может быть и гость: `owned_by` сравнивает `client_user_id` или `contact_email` с почтой сессии.
2. Срочность с ненулевой надбавкой переводит заявку в `pending_payment` и не публикует её до оплаты; остальные публикуются сразу (`create_public_request`).
3. Маскирование — только на выдаче: `PublicRequestItem.from_request` округляет координаты (`round_coordinate`) и не отдаёт контакт; полные данные — `ExecutorRequestItem` после гейта.
4. Гейт исполнителя (`executors/service/feed.py`): сначала `profiles.require_verified` (403), затем `subscriptions.require_active` (402).

## 8. Снимок надбавки за срочность

Правило живёт в `urgency_rules`: `version`, `amounts` (jsonb по уровням), `valid_from`/`valid_to`, `is_active`. Новое правило (`POST /admin/urgency-rules`) закрывает предыдущее (`valid_to`, `is_active = false`) и создаёт версию `+1`; аудит — `urgency_rule.create`.

Снимок пишется в заявку при создании (`backend/app/modules/requests/models.py`):

- `urgency_rule_id` — ссылка на правило, `ON DELETE SET NULL`;
- `urgency_rule_version` — номер версии на момент создания;
- `urgency_amount_minor` — сумма в копейках, `standard` всегда 0.

Правка правила историю не переписывает: `urgency.amount_for` применяется только к новым заявкам, старые показывают сохранённую сумму. Статус оплаты надбавки — `urgency_payment_status` (`not_required`/`pending`/`paid`).

## 9. magic-link и сессии

- `POST /auth/magic-link` — генерирует `secrets.token_urlsafe(32)`, в БД кладёт только `sha256`-хеш, TTL 15 минут; лимиты `MAGIC_LINK_PER_EMAIL_PER_HOUR` (3) и `MAGIC_LINK_PER_IP_PER_HOUR` (10) дают 429. Ответ одинаков для новых и существующих адресов.
- `POST /auth/consume` — принимает токен, помечает `used_at` (повтор и просрочка → 401), при первом входе создаёт `users`, выдаёт роль `client`, а для адресов из `ADMIN_EMAILS` — `admin`. Ставит httpOnly-cookie `COOKIE_NAME` (`samesite=lax`, `secure` по `COOKIE_SECURE`) и возвращает access-токен на `SESSION_TTL_HOURS` (168 ч).
- Сессии — таблица `auth_sessions` с хешем токена; чтение сессии — `deps.get_current_user` (Bearer или cookie), отзыв — `POST /auth/logout`.
- Сайт живёт на своей cookie: `/auth/consume` кладёт `access_token` в `API_SESSION_COOKIE` (`zr_session`) и дальше SSR передаёт его в API Bearer-ом; `/login` и `/auth/logout` — страницы сайта, SPA хранит токен в памяти модуля (`shared/api/client.ts`) и дополнительно шлёт cookie, поэтому перезагрузка страницы восстанавливает сессию через `GET /auth/me`.
- `app/common/mail.py` только логирует факт письма (адрес и TTL), токен в лог не пишет. `MAGIC_LINK_BASE_URL` объявлен в настройках и `.env.example`, но нигде не используется, а маршрут приёма токена на фронте — `/auth/callback`, не `/auth/magic`; на сайте — `/auth/consume`. При подключении реальной отправки письма это надо согласовать.

## 10. Интеграция с backend.w1do.ru

**Подтверждено кодом** (`backend/app/modules/billing/service/w1do.py`, `webhooks.py`):

- заголовки `X-Api-Key`, `Idempotency-Key`, опционально `Authorization: Bearer` с `W1DO_VISITOR_TOKEN`;
- подписка: `POST /api/v1/pay/subscriptions` (путь зашит в клиенте), тело `plan_code` + `return_url`;
- разовый платёж надбавки: `POST` на `W1DO_PAYMENTS_PATH`, тело `amount_minor`, `currency`, `description`, `return_url`, `metadata`;
- ответ разворачивается из `data` или `payment`, нужен `id` платёжного шлюза и `redirect_url`;
- ретраи `W1DO_MAX_RETRIES` с экспоненциальным backoff, `Retry-After` до 30 с, таймаут `W1DO_TIMEOUT_SECONDS`; 429 и 5xx ретраятся, прочие 4xx сразу дают 502;
- наш вебхук — `POST /billing/webhooks/w1do`, подпись `X-Signature`: HMAC-SHA256 от сырого тела с `W1DO_WEBHOOK_SECRET` (допускается префикс `sha256=`), разбор — `WebhookPayload`;
- событие идемпотентно по паре (`provider`, `event_id`) в `payment_webhook_events`; `succeeded`/`paid`/`success` активируют подписку, `failed`/`canceled` меняют статус платежа.

**Предположено, требует сверки с документацией платформы:** наличие и контракт `POST /api/v1/pay/subscriptions`, обёртка ответа в `data`/`payment`, имена полей вебхука (`event`, `event_id`, `payment.status`, `metadata.*`), набор статусов и то, что платформа присылает `X-Signature` именно в таком виде.

**Открытый вопрос:** привязка подписки к visitor платформы. Сейчас в запросах используется один сервисный `W1DO_VISITOR_TOKEN`, поэтому не подтверждено, что платформа различает исполнителей и умеет сопоставить оплату с нашим `metadata.user_id`. Без токена реальный платёж подписки с сайта не проходит (кнопка checkout работает).

## 11. Коды ошибок

Единый конверт `{"error": {"code", "message", "details"}}` (`app/common/errors.py`). `details` у 422 — список `{field, message}`.

| HTTP | code | Когда отдаётся |
| --- | --- | --- |
| 401 | `unauthorized` | нет/истёк токен или cookie (`deps.get_current_user`), magic-link использован или просрочен (`auth.consume_magic_link`), неверная подпись вебхука (`webhooks.handle`), чужой доступ к `/auth/me`, `/me/*`, `/executor/*` |
| 402 | `subscription_required` | `GET /executor/requests` и `POST /executor/requests/{id}/responses` без активной подписки (`subscriptions.require_active`) |
| 403 | `forbidden` | роль не входит в требуемые (`require_roles`, весь `/admin/*`), верификация не одобрена (`profiles.require_verified`), аккаунт заблокирован (`is_active = false`) |
| 404 | `not_found` | заявка не опубликована или отклонена, чужая заявка/отклик (`get_owned`, `get_visible`), платёж из вебхука не найден, нет тарифа, партнёра, профиля или исполнителя в публичном каталоге |
| 409 | `conflict` | повторный checkout того же активного тарифа, повторный отклик, отклик на свою или закрытую заявку, профиль уже создан, надбавка не требуется (`amount_minor <= 0`) |
| 422 | `validation_failed` | ошибки Pydantic-схем, точка вне `SERVICE_AREA_*`, битый `bbox`, радиус вне 1–500 км, суммы вне лимита, отсутствующий или длинный `Idempotency-Key`, `months` вне 1–36, неизвестный статус в вебхуке |
| 429 | `rate_limited` | превышен лимит magic-link на почту или IP |
| 500 / 502 | `internal` | необработанное исключение; сбой шлюза (`UpstreamError`, текст причины уходит в `message`) |

## 12. Связанные документы

- [README](../README.md) — стек, быстрый старт, эндпоинты, инварианты, CI/CD; [runbook](runbook.md) — локальный запуск, запуск превью сайта, обход реестра и sitemap, заявки, переменные окружения, ручная подписка, повтор вебхука, разбор 402/403, аудит.
- [tasks #41](../openspec/changes/rerait-za-rulem-org-v2-marketpleis-voditelei-seo-razdely-meg-41/tasks.md) — что закрыто и что осталось в публичном сайте; [tasks #31](../openspec/changes/marketpleis-topliva-i-tekhpomoshchi-fastapi-monorepo-adminka-31/tasks.md) — бэкенд и админка.
