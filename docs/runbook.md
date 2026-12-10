# Runbook: локальный запуск и разбор инцидентов

Нужно: Python 3.12+ и `uv` (`backend/pyproject.toml`, `uv.lock`), Docker с compose (база, api, web, site), для фронта и сайта локально — Node 22 и npm (`site/package.json`: `node >= 22.23.4`).

## 1. Запуск через Docker

```bash
cp .env.example .env            # перед реальными платежами заполнить W1DO_*
docker compose up -d db         # postgis/postgis:16-3.4, healthcheck pg_isready
docker compose run --rm api alembic upgrade head
docker compose up -d api web site
curl -s localhost:8000/healthz  # {"status":"ok"}
open http://localhost:8080      # SPA через nginx → api
open http://localhost:4321      # публичный сайт (Astro, standalone)
open http://localhost:8000/api/docs
```

`api` стартует только после здоровой БД, `web` — после `/healthz` api, `site` — после api; порт SPA — 8080, API — 8000, сайта — 4321. Healthcheck сайта дёргает `/robots.txt`.

Если порты заняты, поднимите стек на свободных:
`POSTGRES_HOST_PORT=55432 API_HOST_PORT=8100 WEB_HOST_PORT=8090 SITE_HOST_PORT=4390 docker compose up -d --build`.

Сервис `site` в compose передаёт `CMS_BASE_URL`/`CMS_API_KEY`, `W1DO_BASE_URL`/`W1DO_API_KEY` (оба имени — адрес и ключ одной платформы), `LEGACY_API_ORIGIN`, `SITE_URL`, `SITE_NOINDEX`, `SITE_MARKDOWN_AUTOLINK`, `BOT_URL`; для каталога и кабинетов добавьте в compose `API_BASE_URL` (см. §3) — без него сайт отдаёт страницы, а каталог и кабинеты показывают «сервис не подключён». Приём заявок с `/request` от `API_BASE_URL` не зависит: форма уходит на `/api/leads`, тот — в платформу w1do (§12).

### Выкат сайта в Dokploy

Прод-сайт выкатывается отдельным файлом `docker-compose.dokploy.yml` (локальный `docker-compose.yml` не меняется): один сервис `site` собирается из `site/Dockerfile`, слушает внутри контейнера 4321 (`expose`, без `ports`), стоит только во внешней сети `dokploy-network`, наружу — через Traefik.

Домен и TLS задаются в Dokploy у стека; переменные (`W1DO_BASE_URL`/`W1DO_API_KEY`, `CMS_*`, `SITE_*` и остальные из §3) — в окружении стека Dokploy, в git они не попадают. Проверка файла: `docker compose -f docker-compose.dokploy.yml config -q`.

## 2. Локально без Docker

```bash
cd backend
uv sync --frozen --extra dev    # `dev` — optional-dependencies: pytest, ruff, mypy
export DATABASE_URL=postgresql+asyncpg://zarulem:zarulem@localhost:5432/zarulem
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

`app/common/settings.py` читает `.env` из корня и из `backend/`. То же через `make dev`, `make test`, `make lint`, `make migrate`. Фронт: `cd frontend && npm ci && npm run dev` — Vite проксирует `/api` на `VITE_PROXY_TARGET` (по умолчанию `http://localhost:8000`), браузер работает same-origin.

## 3. Публичный сайт (Astro)

Переменные сайта — `site/.env` (образец `site/.env.example`, в git значения не попадают). Читает `site/src/lib/env.ts`: переменные процесса приоритетнее `import.meta.env`, поэтому одно и то же работает в `npm run dev` и в собранном сервере.

| Переменная | Назначение |
| --- | --- |
| `CMS_BASE_URL` | база публичного read-API CMS w1do, например `https://backend.w1do.ru` |
| `CMS_API_KEY` | ключ проекта с правом чтения контента, уходит заголовком `X-Api-Key` |
| `CMS_CACHE_TTL_SECONDS` | TTL кэша ответов CMS в памяти процесса, по умолчанию 300 |
| `CMS_TIMEOUT_MS` | таймаут запроса к CMS, по умолчанию 8000 |
| `API_BASE_URL` | база нашего FastAPI, например `http://127.0.0.1:8000`; пусто — каталог и кабинеты выключены, на приём заявок не влияет |
| `API_TIMEOUT_MS` | таймаут запроса к API, по умолчанию 8000 |
| `API_SESSION_COOKIE` | имя httpOnly-cookie сессии (`zr_session`) |
| `SITE_URL` | публичный адрес для canonical, OG и sitemap, по умолчанию `https://za-rulem.org` |
| `SITE_NOINDEX` | `true` — все страницы `noindex,nofollow`, `Disallow` в robots.txt (тестовый хост) |
| `YANDEX_METRIKA_ID` | номер счётчика Яндекс.Метрики, только цифры (5–12 знаков), например `108393118`; читает `site/src/components/analytics/YandexMetrika.astro` через `getSiteEnv().yandexMetrikaId`, невалидное или пустое значение — на страницах нет ни инлайна `tag.js`, ни пикселя `watch/<ID>`; в compose по умолчанию `108393118` |
| `SITE_MARKDOWN_AUTOLINK` | `1` — включить на проде страховку рендера: голые внутренние пути в текстах CMS оборачиваются в ссылки; включать только при нуле замечаний `npm run check:cms` |
| `W1DO_BASE_URL`, `W1DO_API_KEY` | платформа приёма заявок: `POST ${W1DO_BASE_URL}/api/v1/leads`, ключ `X-Api-Key`; пусто — берутся `CMS_BASE_URL`/`CMS_API_KEY` (тот же адрес и ключ платформы), пусты все четыре — `/api/leads` отвечает `503 leads_unavailable` |
| `LEGACY_API_ORIGIN` | старый `api.za-rulem.org` для чата; пусто — чат-заглушка |
| `BOT_URL` | только переопределяет адрес телеграм-бота: по умолчанию `@help_zarulem_bot` (`https://t.me/help_zarulem_bot`) задан в коде, `site/src/lib/bot.ts` (`BOT_URL_FALLBACK`). Читается на сервере в `site/src/lib/env.ts` (`readHttpUrl`, только `http:`/`https:`); пусто или мусор — `botHref()` отдаёт значение из кода, ссылки в шапке, меню, hero и футере остаются. Исключение — кнопка CTA: она берёт `botUrl` напрямую и без переменной ведёт на `/request`. Значение задаётся в `site/.env` и в окружении контейнера, в git не коммитится |
| `HOST`, `PORT` | адрес и порт standalone-сервера; в compose `0.0.0.0:4321` |

Разработка:

```bash
cd site
npm ci
npm run dev                     # http://localhost:4321, порт из server.port в astro.config.mjs
```

Сборка и превью собранного сервера (`@astrojs/node`, режим standalone):

```bash
cd site
CMS_BASE_URL=https://backend.w1do.ru \
CMS_API_KEY=... \
API_BASE_URL=http://127.0.0.1:8000 \
W1DO_BASE_URL=https://backend.w1do.ru \
W1DO_API_KEY=... \
SITE_URL=http://127.0.0.1:4390 \
npm run build                   # prebuild пересобирает src/lib/legacy-registry.json из docs/seo/url-registry-full.csv
HOST=127.0.0.1 PORT=4390 npm run preview
curl -sI http://127.0.0.1:4390/ | head -1
```

### Сборка и перезапуск сайта

`npm run build` перезаписывает `site/dist/client/_astro` и меняет хеши в именах файлов, а список ассетов вшит в серверный бандл (`assets` в `site/dist/server/entry.mjs`). Процесс, запущенный до сборки, продолжает считать старые файлы существующими: HTML отдаётся со ссылкой на `BaseLayout.<старый-хеш>.css`, запрос этого файла падает в `500` без `Content-Type` (на диске его уже нет), страница открывается без стилей — системный шрифт и синие ссылки. Поэтому после каждой сборки перезапускайте процесс, а не только собирайте.

Симптом и проверка:

```bash
curl -s http://127.0.0.1:4390/ | grep -o '/_astro/[^"]*\.css' | head -1   # какие CSS просит HTML
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4390/_astro/BaseLayout.<хеш>.css  # 200 — норма, 500/404 — старый процесс
```

Сборка и перезапуск одной командой:

```bash
make site-redeploy                # site-build + site-restart, порт 4390
make site-build                   # только сборка
make site-restart                 # только перезапуск на 4390
make site-restart SITE_PORT=4399  # перезапуск на другом порту
```

`site-restart` находит PID по порту `SITE_PORT` (`ss -lptn`, по умолчанию 4390), убивает его и ждёт освобождения порта, затем поднимает `node dist/server/entry.mjs` из `site/` через `setsid nohup` с логом `site/.server.log` и опрашивает `GET /robots.txt`. Если сайт не поднялся, цель печатает хвост лога и завершается с ошибкой; без `site/dist/server/entry.mjs` просит сначала `make site-build`.

Окружение цель берёт из `site/.env.runtime` (`set -a; . site/.env.runtime`), файл вне git (`site/.gitignore`):

| Переменная | Назначение |
| --- | --- |
| `CMS_BASE_URL`, `CMS_API_KEY` | платформа w1do: контент, SEO и приём заявок |
| `SITE_URL` | публичный адрес для canonical, OG и sitemap |
| `HOST`, `PORT` | адрес и порт процесса; `PORT` учитывается, только если `SITE_PORT` не передан явно |

Нет файла — цель печатает предупреждение «окружение не задано» и стартует на значениях, вшитых в сборку: это локальная CMS из `site/.env`, и живой сайт на 4390 теряет боевые данные. Если `CMS_BASE_URL` указывает на `127.0.0.1` или `localhost`, а порт равен боевому `SITE_PUBLIC_PORT` (по умолчанию 4390), цель спрашивает подтверждение (`y`), а без терминала падает с подсказкой: осознанный запуск — `SITE_ALLOW_LOCAL_CMS=1 make site-restart`. На тестовых портах (`SITE_PORT=4399`) локальная CMS даёт только предупреждение.

Проверки сайта: `npm run check` (Astro + TypeScript), `npm run lint`, `npm run test` (500 тестов в 49 файлах), `npm run build`; `npm run check:cms` проверяет text-slug связи CMS, голые внутренние пути в текстах (нужны markdown-ссылки с анкором) и коллизии слагов постов `trassy` с трассами, требует `CMS_BASE_URL` и `CMS_API_KEY`. То же в CI — джоб `check:site` (`.gitlab-ci.yml`), `check:cms` там выполняется только при заданных переменных.

## 4. Миграции и начальные данные

- `alembic upgrade head` применяет `0001_marketplace`, `0002_plan_description` и `0003_executor_catalog` (поля каталога `executor_profiles.city`, `is_available`, `rating`, `reviews_count`); `0001` включает PostGIS, создаёт все таблицы из `Base.metadata`, триггеры `zr_sync_location_*` и GiST-индексы по `location` для `service_requests`, `executor_profiles`, `partners`.
- Отдельного seed-скрипта нет. `0001` вставляет тарифы `start` (1 990 ₽/мес) и `pro` (3 990 ₽/мес) и правило надбавки v1: `urgent` 500 ₽, `critical` 1 500 ₽.
- Роль `admin` появляется при первом входе: адрес из `ADMIN_EMAILS` получает её в `consume_magic_link`.
- Откат для чистой локальной пересборки: `uv run alembic downgrade base` (удаляет все таблицы).

## 5. Переменные окружения бэкенда

Значения и назначение — `.env.example`; читаются в `app/common/settings.py`.

| Переменная | Назначение |
| --- | --- |
| `APP_ENV`, `APP_NAME`, `PUBLIC_BASE_URL` | объявлены в настройках, кодом не используются |
| `API_PREFIX`, `WEB_ORIGIN` | префикс маршрутов `/api/v1` и основной CORS-origin фронта |
| `EXTRA_WEB_ORIGINS` | дополнительные CORS-origin через запятую; по умолчанию `http://localhost:4321,http://127.0.0.1:4390,https://za-rulem.org` (сайт) |
| `POSTGRES_USER`, `_PASSWORD`, `_DB` | реквизиты контейнера `db`; из них compose собирает `DATABASE_URL` |
| `DATABASE_URL` | DSN asyncpg; при локальном запуске ведёт на localhost |
| `COOKIE_NAME`, `COOKIE_SECURE` | имя сессионной cookie API и флаг `secure` (в проде — `true`) |
| `SESSION_TTL_HOURS` | срок жизни сессии, 168 ч |
| `MAGIC_LINK_TTL_MINUTES` | TTL ссылки входа, 15 мин |
| `MAGIC_LINK_BASE_URL` | объявлен, но не используется: mailer ссылку не формирует |
| `MAGIC_LINK_PER_EMAIL_PER_HOUR`, `_PER_IP_PER_HOUR` | лимиты запроса ссылки (3 и 10), превышение — 429 |
| `ADMIN_EMAILS` | адреса, получающие роль admin при входе |
| `CITIES` | города в `GET /public/meta` |
| `SERVICE_AREA_MIN/MAX_LAT`, `_LON` | прямоугольник зоны обслуживания; вне него — 422 |
| `RESPONSE_DEADLINE_MINUTES` | порог просрочки заявки без отклика в админских фильтрах |
| `IP_HASH_SALT` | соль хеша IP при учёте показов и переходов |
| `W1DO_BASE_URL`, `W1DO_API_KEY`, `W1DO_VISITOR_TOKEN` | адрес платформы, `X-Api-Key` и Bearer сервисного visitor; без ключа — 502, без visitor платёж подписки не проходит |
| `W1DO_RETURN_URL`, `W1DO_PAYMENTS_PATH` | возврат после оплаты и путь разового платежа |
| `W1DO_TIMEOUT_SECONDS`, `W1DO_MAX_RETRIES` | таймаут и число ретраев на 429/5xx |
| `W1DO_WEBHOOK_SECRET` | секрет HMAC-SHA256 для `X-Signature` входящего вебхука |

## 6. Выдать подписку вручную при сбое шлюза

1. Найти пользователя: `GET /admin/users?q=<почта>` с админским токеном (в админке — «Пользователи» → подписка).
2. Вызвать ручную активацию:

```bash
curl -s -X POST localhost:8000/api/v1/admin/subscriptions/manual \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"user_id": 12, "plan_code": "start", "months": 1}'
```

Ответ — `user_id`, `plan_code`, `status`, `started_at`, `expires_at`. Срок 1–36 месяцев; активная подписка продлевается на этот срок, новая получает `source = manual`, в `audit_log` пишется `subscription.manual_activate` с администратором и новым сроком. Проверка — `GET /executor/subscription` от имени исполнителя.

## 7. Повторить вебхук

Подпись считается от сырого тела, поэтому тело нужно сохранить как есть:

```bash
BODY='{"event":"payment.succeeded","event_id":"evt-1","payment":{"id":"pay_1","status":"succeeded","amount_minor":199000,"currency":"RUB"},"metadata":{"payment_id":7}}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$W1DO_WEBHOOK_SECRET" | awk '{print $2}')
curl -s -X POST localhost:8000/api/v1/billing/webhooks/w1do \
  -H "X-Signature: $SIG" -H 'Content-Type: application/json' -d "$BODY"
```

Повтор с тем же `event_id` отвечает `{"received": false}` и ничего не меняет — событие уже в `payment_webhook_events`; если платёж уже `succeeded`, ответ тоже `received: false`. Чтобы применить событие заново после исправления данных, отправьте то же тело с новым `event_id`. 404 означает, что платёж не найден: сверьте `metadata.payment_id` и `payment.id` с `payments.id` / `payments.provider_payment_id`.

## 8. Проверить дашборд

`GET /admin/dashboard?from=2026-12-01&to=2026-12-31` (по умолчанию 30 дней): заявки — всего, новые, просроченные, горячие; отклики — всего и принятые; подписки — активные, новые, сумма платежей; партнёры — показы и переходы; серия по дням. Фронт — `/admin`; без роли admin отдаётся `access-denied`. Просрочка считается по `RESPONSE_DEADLINE_MINUTES`, горячие — срочные плюс просроченные.

Границы периода по умолчанию и дни в `series` считаются в таймзоне `TIMEZONE` (по умолчанию `Europe/Moscow`), поэтому ночные заявки попадают в свой календарный день, а не в соседний UTC.

## 9. Что делать при 402/403 у исполнителя

Гейт ленты (`executors/service/feed.py`) проверяет по порядку верификацию, затем подписку.

- **403 `forbidden`** — профиля нет или `verification_status != approved`: смотреть `GET /executor/profile`, одобрить `POST /admin/executors/{user_id}/verify` с `{"approved": true}` (отказ — с `reason`).
- **402 `subscription_required`** — активной подписки нет или истекла: `GET /executor/subscription`, затем ручная выдача (раздел 6) либо checkout с `Idempotency-Key`.
- **403 на `/admin/*`** — у аккаунта нет роли admin: почты не было в `ADMIN_EMAILS` на момент входа, нужен повторный вход.
- **422 на отклике** — поля не прошли схему; список полей лежит в `error.details`.

## 10. Аудит и журналы

Таблица `audit_log`: `actor_user_id`/`actor_email`, `action`, `entity_type`, `entity_id`, `payload`, `ip`, `created_at`. HTTP-эндпоинта чтения нет, смотреть SQL:

```bash
docker compose exec db psql -U zarulem -d zarulem -c \
  "select created_at, actor_email, action, entity_type, entity_id from audit_log order by id desc limit 20"
```

Пишутся: `subscription.manual_activate`, `urgency_rule.create`, `executor.verify`, `dispute.update`, `request.update`, `request.moderate`, `partner.create`/`partner.update`, `banner.create`/`banner.update`, `plan.create`/`plan.update`, `user.update`. Вебхуки — в `payment_webhook_events` (`event_id`, `event_type`, `payload`, `processed_at`). Письма никуда не уходят: `app/common/mail.py` пишет только строку в логгер `app.mail`.

## 11. Обход реестра URL и проверка sitemap

Соберите адреса из `docs/seo/url-registry-full.csv` (колонка `path`, без хоста) и обойдите собранный сайт. Файл не менять — только читать.

```bash
cd /home/w1do/projects/zarulem
tail -n +2 docs/seo/url-registry-full.csv | cut -d, -f2 > /tmp/urls.txt
wc -l /tmp/urls.txt                       # 1866
SITE=http://127.0.0.1:4390

# коды без перехода: ожидаем 1775 × 200 и 91 × 301
xargs -a /tmp/urls.txt -P 8 -I{} curl -s -o /dev/null --max-time 15 -w '%{http_code}\n' "$SITE{}" \
  | sort | uniq -c

# с переходом: каждый адрес должен закончиться 200 (404 — 0)
xargs -a /tmp/urls.txt -P 8 -I{} curl -s -o /dev/null -L --max-time 20 -w '%{http_code}\n' "$SITE{}" \
  | sort | uniq -c
```

Если 301 ведёт не туда, смотрите `site/src/lib/redirects.ts` и `site/src/middleware.ts`; цепочки из двух переходов означают, что слэш-форма обходится не тем 301 (в `astro.config.mjs` должно быть `trailingSlash: 'ignore'`).

Карта сайта:

```bash
curl -s "$SITE/sitemap-index.xml" | head -5
for n in $(curl -s "$SITE/sitemap-index.xml" | grep -o 'sitemap-[0-9]*\.xml'); do
  curl -s "$SITE/$n"
done | grep -o '<loc>[^<]*</loc>' | sed 's/<[^>]*>//g' > /tmp/locs.txt
wc -l /tmp/locs.txt

# нет ли в карте noindex-адресов: марка топлива × город вне реестра и чат-заглушка
grep -c 'ceny-na-benzin/ai95' /tmp/locs.txt       # 0
grep -cE '/(chat|chat-voditeley)$' /tmp/locs.txt   # 0 при пустом LEGACY_API_ORIGIN

# карта = реестр + CMS: хаб ветки услуг и каталог исполнителей города входят только со старым адресом
grep -c '/moscow/services/tehpomosch' /tmp/locs.txt      # 0 — адреса не было на старом сайте
grep -c '/saint-petersburg/drivers' /tmp/locs.txt        # 1 — адрес есть в реестре
```

Перед этим карта должна быть собрана из свежего реестра: `npm run registry` (то же делает `prebuild`) пересобирает `site/src/lib/legacy-registry.json` из `docs/seo/url-registry-full.csv`. Если правки реестра нет, файл брать из репозитория.

Точечно сверить robots и canonical страницы: `curl -s "$SITE/moscow/ceny-na-benzin/ai95" | grep -o '<meta name="robots"[^>]*>'` — должно быть `noindex, follow`; у адреса из карты — `index, follow` (или robots CMS) и `<link rel="canonical" href="...">` на себя.

## 12. Отправить тестовую заявку и найти её в CMS

Форма сайта ходит на `POST /api/leads`, сервер — в платформу w1do (`POST ${W1DO_BASE_URL}/api/v1/leads`, `X-Api-Key`).

```bash
curl -sS -X POST "http://127.0.0.1:4390/api/leads" \
  -H 'Content-Type: application/json' \
  -d '{"source":"runbook","requestId":"runbook-1","subject":"Проверка приёма заявок","message":"Тестовая заявка из runbook","phone":"+79000000000","email":null,"pageUrl":"http://127.0.0.1:4390/","details":{},"honeypot":""}' \
  -w '\nHTTP %{http_code}\n'
```

Успех — `201` и `{"ok": true, "id": <номер>}`. Заполненный `honeypot` даёт `200 {"ok":true,"id":null}` без отправки; `502` — платформа недоступна или не приняла тело, `503` — не заданы ни `W1DO_BASE_URL`/`W1DO_API_KEY`, ни `CMS_BASE_URL`/`CMS_API_KEY`, `429` — частые отправки (платформа может прислать `Retry-After`), `422` — отказ платформы по полям (текст в `error.message`, поля в `error.details`).

Где найти: консоль CMS w1do проекта ZaRulem → раздел «Заявки»; через MCP — `leads_list` (фильтр по источнику `runbook`) и `leads_show` по номеру. Если заявки нет, проверьте логи сайта (`[site] /api/leads: платформа ответила <код>`) и ключ `W1DO_API_KEY` либо `CMS_API_KEY` (право приёма заявок).

## 13. Где смотреть HTTP-коды и логи

- Один адрес: `curl -sI "$SITE/about/" | head -3` (301), `curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' "$SITE/about/"`.
- Массово — обход из §11; цепочку переходов видно с `-L -w '%{num_redirects} %{url_effective}'`.
- Логи контейнеров: `docker compose logs -f site`, `docker compose logs -f api`; сайт пишет предупреждения `[site] ...` (CMS недоступна, пустой sitemap, ошибки `/api/leads`), не логируя ПДн.
- Локальный `npm run dev`: коды и ошибки — в терминале Astro; SSR-ошибки страницы видны там же.
- Бэкенд: `GET /healthz`, `GET /api/docs`, журнал `audit_log` (§10).

## 14. Если недоступна CMS или API

- **CMS недоступна.** Загрузчики `site/src/lib/cms/load.ts` ловят ошибку и отдают пустой срез: страницы и хабы рендерятся без данных, записи — 404, главная — только hero. В логах `[site] <раздел>: данные CMS недоступны — ...`. Проверка: `curl -s -o /dev/null -w '%{http_code}\n' -H "X-Api-Key: $CMS_API_KEY" "$CMS_BASE_URL/api/v1/content/collections/faq/entries?per_page=1"` — 200; 401/403 — ключ, 5xx — платформа. `sitemap.xml` при недоступной CMS собирается без записей CMS (`[site] sitemap без данных CMS`).
- **API (FastAPI) недоступен или не задан.** `API_BASE_URL` пусто — `ApiConfigError`, страницы каталога и кабинетов показывают «Сервис ещё не подключён» (`site/src/lib/api/notices.ts`); сеть/таймаут — «Сервис недоступен» с кнопкой повтора; 401 — вход по ссылке. Проверка: `curl -s localhost:8000/healthz` и `curl -s "$API_BASE_URL/api/v1/public/meta" | head -c 200`.
- **Заявки с `/request` не доходят.** Страница и форма рендерятся, но отправка зависает или отвечает ошибкой: `/api/leads` не зависит от `API_BASE_URL`, поэтому смотреть надо платформу — `W1DO_BASE_URL`/`W1DO_API_KEY`, а при их пустоте `CMS_BASE_URL`/`CMS_API_KEY` (ключ нужен с правом приёма заявок). Проверка — `curl -X POST` из §12: `201 {"ok":true,"id":…}` — норма, `503 leads_unavailable` — пусты все четыре переменные, `422` — отказ платформы по полям (список в `error.details`), `429` — слишком частые отправки (в ответе `Retry-After`), `502` — платформа недоступна или ответила не тем кодом (в логе `[site] /api/leads: платформа ответила <код>`). Ключ и адрес в браузер не попадают, поэтому проверяются только на сервере сайта.
- **Чат пустой.** Это ожидаемо: `LEGACY_API_ORIGIN` пуст или старый API отвечает 404, страница показывает заглушку, `noindex, follow`, в sitemap её нет — так и задумано (§9.8 tasks #41).

## 15. Проверки перед коммитом

```bash
cd backend && uv run ruff check . && uv run mypy app && uv run pytest -m "not integration" -q
cd frontend && npx tsc --noEmit && npm run lint && npm run build
cd site && npm run check && npm run lint && npm run test && npm run build
```

Геопоиск проверяется на живом PostGIS: `ZARULEM_INTEGRATION_DATABASE_URL=... uv run pytest -m integration -q`.
