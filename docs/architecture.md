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

`site/` — отдельное приложение на Astro 7 (`astro.config.mjs`: `output: 'server'`, адаптер `@astrojs/node` в режиме `standalone`, React-интеграция, `trailingSlash: 'ignore'`, порт 4321). Данные двух природ: контент — CMS w1do, маркетплейс — наш FastAPI. Ни один источник не обязателен для запуска: без CMS страницы рендерятся пустыми, без `API_BASE_URL` каталог и кабинеты показывают экран «сервис не подключён». Заявка с `/request` от `API_BASE_URL` не зависит: форма уходит на серверный `/api/leads`, а тот передаёт её в модуль leads платформы w1do (см. §5).

| Слой | Содержимое |
| --- | --- |
| `lib/cms/` | типизированный клиент CMS w1do: `X-Api-Key`, конверт `{data, meta}`, `CmsError`/`CmsNotFoundError` (`error.code`, `trace_id`, `details`), таймаут, один ретрай 5xx, TTL-кэш в памяти (`cms/cache.ts`, `CMS_CACHE_TTL_SECONDS`); загрузчики страниц — `content.ts`, `load.ts`, `pages.ts`, `collections.ts`, `values.ts` |
| `lib/api/` | наш FastAPI: `server.ts` (SSR, абсолютная база `API_BASE_URL`, Bearer из cookie), `browser.ts` (острова, база `/api/platform`), `proxy.ts` (белый список методов и путей для прокси), `http.ts`/`client.ts`/`errors.ts` (конверт ошибок, `ApiError`, `details` 422), `catalog.ts`, `forms.ts`, `account.ts`, `cabinet.ts`, `types.ts` |
| `lib/indexability.ts` | один модуль решений для `<meta name="robots">` и sitemap: `isLegacyRegisteredPath`, `metaRobots`, `NOINDEX_FOLLOW`, предикаты по типам страниц (см. §6) |
| `lib/media/assets.ts` + `components/ui/MediaImage.astro` | реестр картинок: 53 файла в `site/public/media` (SVG из склада media-assets и `og-default.png`), у каждого путь, ширина и высота из `viewBox` и русский alt; компонент держит пропорции по этим размерам |
| `lib/routes.ts`, `lib/blog.ts`, `middleware.ts`, `lib/city-context.ts`, `redirects.ts` | построение адресов (включая рубричные адреса блога), город запроса из URL и cookie, один 301 со слэш-формы и легаси-редиректы |
| `lib/reading-time.ts` | время чтения поста: `wordCount` (слова `\p{L}\p{N}`, код, адреса ссылок и теги не считаются), `readingTime` (180 слов/мин, `Math.ceil`, минимум 1), `formatReadingTime` → «5 мин чтения» (`site/src/lib/reading-time.ts:8-69`); считают шапка поста и `BlogCardItem.readingMinutes` в `lib/blog.ts:140-169` |
| `lib/sitemap.ts`, `sitemap-source.ts`, `legacy-registry.json` | сборка карты сайта (см. §6) |
| `lib/home.ts` | главная: `homeSectionPlan` (`site/src/lib/home.ts:205-223`) отбирает опубликованные записи `home-sections` по `sort`, по одной на `kind`, и выбрасывает секции без данных (`hasData`, `:172-199`); здесь же счётчики `homeNumbers` (`:159`), вопросы `homeFaqItems` (`:77`) и `homeFaqGroups` (`:92`, тот же набор уходит в `FAQPage`), а также разбор markdown-тела секций |
| `lib/home-map.ts` | данные карты: `homeMapData` (`site/src/lib/home-map.ts:76-114`) отдаёт все города сайта ссылками на `/<city>/` и метки тех, у кого есть координаты; ссылки отсортированы по населению (`population`), при равенстве — по названию; `homeMapTopCities` (`:69-74`, `HOME_MAP_TOP_CITIES = 5`) берёт крупнейшие для списка под картой; `homeMapMarkers` (`:117-119`) — только поля для Leaflet |
| `lib/city-search.ts` | поиск по городам для секции карты, без зависимостей от CMS: `normalizeCityQuery` (регистр, `ё`→`е`, дефисы и пробелы), `searchCities` (совпадение по названию города или области, лимит `CITY_SEARCH_LIMIT = 24`) и `cityListState` (топ без запроса, совпадения, подпись «и ещё N», пустое состояние, счётчик); склонение «город/города/городов» — `cityNoun` и `citiesRestLabel`, его же берёт `citiesCountLabel` в `home-map.ts` |
| `components/home/*` + `SectionRenderer.astro` | 16 компонентов секций и одна ветка на `kind` (`site/src/components/home/SectionRenderer.astro:31-46`); двухтонный заголовок — `ServiceHeading.astro` поверх общего хелпера `site/src/lib/section-heading.ts`; hero — `HeroSection.astro` с тёмной панелью, стопкой партнёров `HeroPartnersCarousel.astro` (CSS `scroll-snap` плюс ванильный скрипт) и данными `hero-partners-data.ts`; услуги — статичная сетка `ServicesSection.astro` на `ServicesCard.astro`, React-острова карусели услуг больше нет |
| `components/ui/*` | базовый набор и примитивы: `Card` (оболочка: `href`, `tone`, `layout`, `size`, слоты `visual`/default/`meta`), `CardVisual` (градиентный мокап, шесть вариантов, `aria-hidden`), `CardGrid` (bento-сетка, классы `.card-grid__wide`/`.card-grid__tall` в `global.css`), `Icon` (41 имя, штрих 1.5, плашка 40×40 `plate`), `Badge` (`neutral`/`accent`/`muted`), `Button` (`primary`/`secondary`/`ghost`/`arrow`), `SectionTitle` (надзаголовок, двухтонный `h2`, подзаголовок, `decor`, `illustration`, слот `action`), `Faq` (две колонки, аккордеон на `details/summary`, отбор из `faq-items`), `SeoText` (блоки `heading`/`paragraph`/`list`/`callout`), а также `RulerDivider`, `MediaMask`, `FloatingCard`, `MonoLabel`, `GiantWord`, `DecorBackground` и `MediaImage` |
| `lib/faq-items.ts` | вопросы FAQ: модель `FaqItem`, `readFaqItem` (запись без `question`/`answer` пропускается с предупреждением), `selectFaqItems` (опубликовано плюс совпадение по слагу, городу и категории с добором общих), `faqGroupsFor` (та же выборка, при пустом результате — запасной набор страницы), `groupFaqItems` (внутри группы по `sort`, затем по вопросу; общие в конце) — единственный источник и для компонента, и для разметки `FAQPage` |
| `lib/seo-text.ts` | `parseSeoBlocks`: нормализация блоков SEO-текста из массива, JSON-строки, записи CMS (`blocks` или `values.blocks`); неизвестный тип и пустой текст пропускаются с предупреждением, битый JSON даёт пустой набор |
| `lib/seo-blocks.ts` | утверждённые SEO-тексты левой колонки FAQ: `FAQ_SEO_BLOCKS` по слагу страницы (`drivers`, `avtopomoshch`, `ceny-na-benzin`, `queue`), значение — массив `SeoTextBlock`; ключ совпадает со значением поля `pages` коллекции `faq-items` |

**Главная: цепочка.** `lib/cms` → `lib/home.ts` → `SectionRenderer.astro` → компоненты `home/*`. `loadSiteContent` (`site/src/lib/cms/content.ts:186`) параллельно забирает 12 коллекций CMS (включая `faq-items`), посты и рубрики; `homeSectionPlan` сортирует `home-sections` по `sort`, берёт по одной секции на вид, пропускает записи без известного `kind` с предупреждением в лог и записи, которым нечем заполниться (`services`, `map`, `cities`, `partners`, `cases`, `blog`, `reviews`, `faq`, `numbers` — по данным коллекций; `road_help`, `why_us`, `safety`, `how_it_works` — по телу записи). `site/src/pages/index.astro:24-39` считает план, собирает JSON-LD и рендерит `plan.map`: вид `hero` идёт тем же путём, а без записи `hero` страница выводит `HeroSection` с шаблонным заголовком (`:38`). Секция без данных прячется сервером, а не CSS.

Сейчас на главной 16 опубликованных записей `home-sections`: hero, услуги, карта городов (`kind=map`, `sort` 25 — сразу после услуг, запись CMS 488), города, помощь на трассе, как заказать, почему мы, цифры, безопасность, партнёры, кейсы, отзывы, блог, FAQ, CTA и футер-навигация. Один `h1`, `h2` в каждой секции, JSON-LD `Organization` + `WebSite` + `FAQPage` из тех же вопросов, что видит посетитель, `og:image` по умолчанию — `site/public/media/og-default.png` 1200×630 через `media.openGraph.default` и `src/components/Seo.astro:51-54`. Карта даёт внутренние ссылки на 294 города сайта (277 из CMS плюс 17 статических): сервер рендерит пять крупнейших по населению карточек, остальные ищутся полем под картой.

**Остров карты.** `MapSection.astro` рендерит рамку с плейсхолдером (`aspect-ratio` 1440/620, на ≤768 — 4/3, точки `grid-dashed` и счётчик) и список городов под ней — он работает без карты и без JS (`site/src/components/home/MapSection.astro:107-116`). Ниже `<HomeMap client:visible points={markers} />` (`:78`): `HomeMap.tsx` грузит Leaflet отдельным чанком только в браузере (`lazy`, `site/src/components/home/HomeMap.tsx:12-34`), потому что Leaflet обращается к `window` ещё при импорте. Подложка — тайлы OpenStreetMap (`https://{s}.tile.openstreetmap.org`, `site/src/components/home/HomeMapCanvas.tsx:12`): Carto Positron без ключа отдаёт водяные знаки, монохромность даёт CSS-фильтр. Метка — `divIcon` с настоящей ссылкой на `routes.city(slug)` (`site/src/lib/routes.ts:39`), `aria-label` и `title`: клик и Enter уходят на `/<city>/` без обработчиков Leaflet (`:29-41`). Тайловый слой скрыт от скринридера, у контейнера `role="region"` и подпись «Карта городов» (`:48-61`), при `prefers-reduced-motion` анимации карты выключены (`:43-45`, `:80-82`). Зависимости — `leaflet`, `react-leaflet`, `@types/leaflet` (`site/package.json`).

**Список городов под картой.** Сервер выводит пять крупнейших по населению карточек (`homeMapTopCities`, `:107-116`), а полный список — имя, область и адрес — уезжает в HTML JSON-индексом: `<script type="application/json" data-map-data>` (`:129`, `is:inline`, `<` экранируется в `\u003c`, чтобы данные CMS не оборвали тег). Фильтрует его ванильный скрипт без React-острова (`:136-210`): `cityListState` ищет по названию города и области, показывает не больше 24 совпадений (`CITY_SEARCH_LIMIT`) с подписью «и ещё N городов», счётчиком «Найдено: N» в `aria-live` и пустым состоянием. Без JavaScript контейнер поиска остаётся `hidden` (`:94`): видны те же пять карточек и ссылка «Не нашли город? Все города» на `/goroda` (`:122-127`).

**Примитивы и токены.** Вся графика секций собрана из `components/ui/*`: линейка-«штрихкод» `RulerDivider` (`inverse` для тёмной секции и футера), маски фото `MediaMask` (`rounded`, `stadium`, `top`), плавающие карточки `FloatingCard` (`accent`, `surface`, `glass`; на ≤480px уходят в поток), моно-подпись `MonoLabel` с меткой-«прицелом» и счётчиком, гигантское слово `GiantWord`, фоновый слой `DecorBackground` (градиенты и SVG-паттерны, `aria-hidden`, `pointer-events: none`). Токены палитры, шрифтов, радиусов, теней, бордеров, паттернов, пластики карточек (`--card-*`) и мер статьи объявлены только в `site/src/styles/global.css:49-253`; в компонентах допустимы `var(--*)` и никаких литералов цвета (см. [design.md](design.md)). Пластика карточек одна на сайт: `border: 1px solid var(--card-border)`, радиус `--card-radius`/`--card-radius-feature` (10 px), многослойная тень `--card-shadow`, наведение и `:focus-visible` — `translateY(--card-lift)`, `--card-shadow-hover` и акцентная обводка. Оболочки, которые не могут быть `Card` (вопрос FAQ, `figure` отзыва, карточка карусели услуг, город на карте), берут те же токены в своих стилях. Витрина примитивов — `/dev/primitives` (`site/src/pages/dev/primitives.astro`): в `npm run dev` показывает компоненты, в продакшен-сборке отвечает 404 и не индексируется.

**Новая секция.** Порядок: 1) значение `kind` добавить в `HOME_SECTION_KINDS` (`site/src/lib/cms/collections.ts:166-184`) и в `settings.options` поля `kind` коллекции `home-sections` в CMS; 2) завести запись `home-sections` с `kind`, `sort`, `is_published` — порядок и состав задаёт редактор, а не шаблон; 3) если секция живёт на данных, добавить её в `DATA_KINDS` и в `hasData` (`site/src/lib/home.ts:23-33`, `:172-199`); 4) добавить ветку в `SectionRenderer.astro`; 5) написать компонент в `site/src/components/home` и, если нужен новый вид данных, функцию-загрузчик рядом с `home-map.ts`. Неизвестный `kind` не ломает страницу: он пропускается с предупреждением (`site/src/lib/home.ts:213-217`).

Острова (React): `HomeMap` (`client:visible`), `RequestForm` (`client:load`), `FuelDeliveryCalculator`, `SubscriptionCheckout`, `ContactForm` и чаты (`client:visible`). Стопка партнёров в hero и сетка услуг островами не являются: `HeroPartnersCarousel.astro` — серверная разметка плюс ванильный скрипт на `scroll-snap`, услуги — статическая сетка. Мобильное меню островом больше не является: `MobileMenu.astro` рендерится сервером, поведение даёт ванильный скрипт. Остальное — SSR/статический Astro без гидратации: каталог, карточки, кабинеты, информационные страницы.

**Город запроса.** `site/src/middleware.ts` после `canonicalRedirect` вызывает `resolveCity` (`site/src/lib/city-context.ts`): первый сегмент пути ищется в индексе публичных слагов (`citySlugIndex`, CMS-города плюс `STATIC_CITIES`), найденный город пишется в `Astro.locals.city` (`site/src/env.d.ts`). На нейтральных страницах (`/`, `/blog`, `/voprosy`) город берётся из cookie; неизвестный слаг в URL или cookie игнорируется, 404 отдают сами страницы `[city]`, middleware коды не меняет. Cookie `zr_city`: `HttpOnly`, `Path=/`, `Max-Age` 31 536 000 (год), `SameSite=Lax`, `Secure` при https-`SITE_URL` (`cityCookieOptions`); `Set-Cookie` ставится только когда город из URL отличается от cookie, поэтому повторный заход и нейтральные страницы заголовок не переписывают; баннера «вы из другого города?» на нейтральных страницах нет. `Vary: Cookie` не выставляется, canonical, robots и sitemap от cookie не зависят. Префикс `/api` middleware пропускает (`CITYLESS_PREFIXES`) — на API-ответах города нет. Город рендерит сервер: подпись `CityPicker` (название или «Город», текущий отмечен `aria-current="page"`) и городозависимые ссылки мега-меню (`buildMegaMenu(content, citySlug)`); без города ссылки ведут в нейтральные `/goroda`, `/ceny-na-benzin`, `/queue`.

**Блог и адреса статей.** Адреса строит `site/src/lib/routes.ts`: `blogCategory` → `/blog/{rubric}`, `blogCategoryPost` → `/blog/{rubric}/{slug}`, `blogRoad` → `/blog/trassy/{road}`; `TRASSY_ROUTE_SEGMENT` — сегмент `trassy`. `blogCategoryPost` отказывает для рубрики `trassy` и слага `trassy`: рубрика живёт страницами трасс. `site/src/lib/blog.ts` выбирает адрес поста (`blogPostPath`): `trassy` → страница трассы, иначе рубрика из `primary_category_id` (запасной вариант — `categories[]`), пост без рубрики остаётся на `/blog/{slug}`. Роутинг: `site/src/pages/blog/[slug].astro` — единственный обработчик `/blog/{x}` (рубрика → листинг, пост → один 301 на канонический адрес, иначе 404), `site/src/pages/blog/[category]/[slug].astro` — статья, `site/src/pages/blog/trassy/[road].astro` — статика трасс, которая приоритетнее динамики, `site/src/pages/blog/index.astro` — листинг блога. Хаба `/blog/trassy` нет: рубрика `trassy` исключена из листингов (`isBlogCategoryPage`) и отдаёт 404. Sitemap (`site/src/lib/sitemap.ts`) берёт `/blog/{rubric}` и `blogPostPath`, старые `/blog/{slug}` в карту не входят; закрытые страницы отсекают `isBlogPostIndexable`/`isBlogCategoryIndexable` (`site/src/lib/indexability.ts`). Внутренние ссылки в карточках, промо меню и крошках строит `blogPostPath`; `canonical` страница вычисляет из маршрута, а `json_ld` выводится из CMS как есть — поэтому `seo.canonical` и `url` в `json_ld` постов нужно держать на рубричном адресе.

**Страница статьи.** `BlogPostPage.astro` рисует шапку слотом `header` в `PageLayout` (`site/src/components/layout/PageLayout.astro:57-68`): пилюля рубрики, `h1`, лид и мета «дата · время чтения · теги»; теги — подписи без ссылок, маршрута тега нет (`site/src/components/pages/BlogPostPage.astro:62-89`). Тело — `PostBody.astro`: обложка как LCP (`loading="eager"`, `fetchpriority="high"`), баннер-полоса `aspect-ratio: 16 / 5` с `max-block-size` 240px (160px на ≤768px) и `loading="lazy"`, блоки с `h2` в колонке и `Prose` (`site/src/components/pages/PostBody.astro:12-118`). Широкая колонка — только у статьи: `Prose` принимает пропс `width: 'text' | 'post'`, по умолчанию 74ch, а в `post` — единая колонка поста `--measure-post` (1180px, не шире контейнера): шапка, текст и обложка стоят по одной левой грани, текст идёт по левому краю, иллюстрация и таблица — по той же ширине. Режим `post` включают статья и страница трассы (`site/src/pages/blog/trassy/[road].astro:77`), остальные 12 файлов с `Prose` остаются в узком режиме (`site/src/components/pages/Prose.astro`). Текст статьи: 18px/1.75, лид 21–22px, `h2` до 34px, `h3` 22–24px, цитата-карточка на мятном градиенте, мятные маркеры `ul`, моно-нумерация `ol`, `==подсветка==`, `figure` с подписью и таблица в карточке `.prose-table`. Разметку разбирает `site/src/lib/markdown.ts` при `html: false`: правила `prose_mark`, `prose_figures` (размеры-заглушка 1200×800 до подключения реестра), `prose_quotes` (цитата и источник с тире), обёртка таблицы. Контракт держат тесты: `site/tests/cards-design.test.ts` (токены `--card-*`, `Card`/`CardVisual`/`CardGrid`/`BlogCard`), `site/tests/post-typography.test.ts` (режимы `Prose`, цитата, списки, обложка, баннер), `site/tests/reading-time.test.ts` (счёт слов и подпись), дополнение `site/tests/markdown.test.ts` (подсветка, `figure`, цитата, таблица).

**Производительность и доставка.** Замер 2026-12-09, Lighthouse 13.7.0 mobile на локальном превью собранной страницы: Performance 98, Accessibility 100, Best Practices 100, SEO 100; LCP 2.3 с, CLS 0, TBT 0 мс, FCP 1.4 с, Speed Index 1.4 с, вес страницы 348 KiB (до правок — 81 / 93 / 100 / 100 при LCP 4.6 с). Отчёт — `/tmp/lh-home-2.json`. Что именно дало цифры:

- **gzip в приложении.** `site/src/middleware.ts:6` перечисляет сжимаемые типы — `text/html`, `application/xml`, `text/xml`, `application/json`; `compressed` (`:13-30`) сжимает только ответы со статусом 200 и непустым телом, пропускает `HEAD`, ответы с уже выставленным `content-encoding` и запросы без `gzip` в `accept-encoding`, ставит `content-encoding: gzip` и `vary: accept-encoding`, удаляет `content-length` и отдаёт поток через `CompressionStream`. Причина: node-адаптер отдаёт сгенерированные страницы без `Content-Encoding`, а прокси перед приложением в проде нет, поэтому HTML главной (~180 КБ) уезжал в браузер целиком.
- **Чего middleware не касается.** Файлы `dist/client` (то есть `site/public/media`, шрифты и хэшированные `_astro/*.js|css`) отдаёт статический обработчик node-адаптера — `send` срабатывает раньше SSR-обработчика (`@astrojs/node/dist/standalone.js:44`), и middleware Astro для них не вызывается. Эти файлы уходят без нашего gzip: сжимает хостинг или CDN. Это ограничение выбранного adapter-режима, а не баг; при переезде на прокси/платформу с brotli это закроется там же.
- **Прелоад картинки первого экрана.** `BaseLayout.astro:29` принимает проп `preloadImages`, `:83-85` печатает `<link rel="preload" as="image" fetchpriority="high">`; `site/src/pages/index.astro:40-42` передаёт пропом иллюстрацию-заглушку правой колонки hero, когда партнёров в CMS нет, — до запроса их логотипы неизвестны. С тёмной панелью hero (change #56) LCP-элементом стал текст, картинка грузится лениво, поэтому прелоад нужен только для этой заглушки.
- **Leaflet вне критической цепочки.** Стили Leaflet не подключены в шапке документа: `HomeMap.tsx:2` берёт адрес через `?url`, `:17-27` вставляет `<link rel="stylesheet">` уже в браузере и монтирует карту после загрузки CSS, сам Leaflet приходит отдельным чанком (`lazy`, `:12`).
- **Мобильное меню без React.** `MobileMenu.astro` отдаёт разметку сервером и ~0.7 КБ ванильного скрипта (`:50`): открытие, закрытие по ссылке, повторному клику и Escape; React-остров `MobileMenu.tsx` удалён, гидратации и его чанка на главной нет.
- **Фон hero и контраст индексов.** `site/public/media/bg-automotive-rows.svg` сжат с 176 до 52 КБ без потери геометрии (`<defs>` + `<use>` вместо повторов групп); ленты услуг с дублями карточек больше нет — сетка `ServicesSection.astro` статична, копий ссылок в разметке нет, поэтому `tabIndex={-1}` не нужен.

Карта сайта собирается только из реестра старых адресов и опубликованных записей CMS: `EXISTING_HUB_ROUTES` (16 статических хабов) + CMS + `legacy-registry.json` (1 866 путей), `sitemap-index.xml` → `sitemap-N.xml` по 5 000 URL, `robots.txt` ссылается на индекс. `noindex`-страницы в карту не попадают, адреса из 301 — тоже. Комбинации шаблонов (пары «топливо/сеть × город», «услуга × город», хабы веток услуг, городской каталог исполнителей) входят только при наличии адреса в реестре или поштучной записи `service-city`.

## 5. Интеграции

**CMS w1do (контент).** `CMS_BASE_URL` и `CMS_API_KEY` (заголовок `X-Api-Key`), публичный read-API отдаёт только `published`. Формат ответа — конверт `{data, meta}`; ошибки — `{error: {code, message, details, trace_id}}`. Кэш ответов в памяти процесса (`CMS_CACHE_TTL_SECONDS`, по умолчанию 300 с), таймаут `CMS_TIMEOUT_MS` (8000), один ретрай на 5xx. Связи коллекций хранятся слагами; их целостность проверяет `site/scripts/check-cms-integrity.ts` (`npm run check:cms`): битые связи, голые внутренние пути в текстах (`answer`, `body`, блоки постов) и коллизии слагов постов рубрики `trassy` с трассами — любая находка даёт exit 1.

**Наш FastAPI (маркетплейс).** `API_BASE_URL` (например `http://127.0.0.1:8100`), таймаут `API_TIMEOUT_MS`. SSR-страницы берут токен из cookie `API_SESSION_COOKIE` (по умолчанию `zr_session`) и передают его в API заголовком `Authorization`; острова ходят на same-origin `/api/platform/**`, прокси проверяет метод и путь по белому списку (`site/src/lib/api/proxy.ts`) и сохраняет cookie first-party. CORS бэкенда расширен `EXTRA_WEB_ORIGINS`. Приём заявок сюда не входит: `/api/leads` читает `W1DO_BASE_URL`/`W1DO_API_KEY` с фолбэком на `CMS_BASE_URL`/`CMS_API_KEY` — обе пары указывают на одну платформу (`site/src/lib/env.ts`).

**Заявки.** `POST /api/leads` сайта (`site/src/pages/api/leads.ts`) проверяет тело по контракту формы (16 КБ тело, 8 КБ `details`, `source`, `phone`, обязательный `requestId` 1–128 знаков, honeypot) и переводит поля в контракт платформы (`requestId` → `payload.request_id`, honeypot → `website`): `POST ${W1DO_BASE_URL}/api/v1/leads` с `X-Api-Key`. Ответы: `201 {ok, id}` от платформы, `200` при заполненном honeypot (заявка гасится), `400`/`413` — тело, `422`/`429` — от платформы, `502`/`503` — платформа недоступна или не настроена. Ключ и адрес платформы живут только на сервере, ПДн и ключи не логируются.

**Бот для заявок.** Адрес по умолчанию — `@help_zarulem_bot` (`https://t.me/help_zarulem_bot`) в `site/src/lib/bot.ts`: `BOT_URL_FALLBACK`, общая подпись `BOT_CTA_LABEL` («Заказать в боте»), `botHref()` (env `BOT_URL`, если это `http(s)`, иначе фолбэк) и `botHandle()` (ник из адреса `t.me`). `BOT_URL` (`site/src/lib/env.ts`, `readHttpUrl` — только `http:`/`https:`) только переопределяет адрес, ссылка на бота есть в любой сборке. Пять точек входа: шапка `Header.astro` (пилюля «Заказать в боте», на 1181–1360 px подпись «Бот», ≤840 px скрыта и живёт в меню), мобильное меню `MobileMenu.astro` (кнопка под «Оставить заявку»), hero `HeroSection.astro` (вторичная ссылка рядом с «Выбрать услугу»), футер `Footer.astro` (пилюля с ником `@help_zarulem_bot`) и CTA `CtaSection.astro`. CTA читает `getSiteEnv().botUrl` напрямую, поэтому при пустом `BOT_URL` её кнопка ведёт на внутреннюю `/request`, а не на фолбэк `botHref()`. Переменная читается на сервере, в клиентский JS не попадает; внешний адрес открывается в новой вкладке с `rel="noopener noreferrer"`. Значение задаётся в `site/.env` и в окружении контейнера, в репозиторий не коммитится.

**Cookie-сессия.** `/login` просит у API ссылку (`POST /auth/magic-link`), `/auth/consume` принимает токен, вызывает `POST /auth/consume` и кладёт `access_token` в httpOnly-cookie сайта (`site/src/pages/auth/consume.astro`), `/auth/logout` удаляет cookie и вызывает API. Отдельной регистрации нет: пользователь создаётся при первом входе. Bearer-токен в браузере не хранится.

**Старый бэкенд.** `LEGACY_API_ORIGIN` — адрес `api.za-rulem.org` для чата водителей. Он мёртв (404 на `/items/driver_chat_messages`), переменная пуста, поэтому чат и городские чаты — заглушка с `noindex, follow` и вне sitemap. Настройка живёт в `site/src/lib/legacy/config.ts`.

## 6. Индексируемость

Источника два: реестр старых адресов и CMS.

- **Реестр.** `docs/seo/url-registry-full.csv` (1 866 URL, выгрузка Вебмастера и старого sitemap) собирается в `site/src/lib/legacy-registry.json` скриптом `site/scripts/build-registry.ts` (запускается в `prebuild`). Реестр отвечает на вопрос «был ли адрес на старом сайте»: пары «топливо × город» и «сеть × город» индексируются только при наличии в реестре, тысячи сгенерированных комбинаций остаются `noindex, follow`.
- **CMS.** Опубликованные записи и страницы дают адреса и флаги (`seo_noindex`, `price_page_enabled`, `is_published`, `robots` города).

Правило одно: **`noindex`-страница не попадает в sitemap**. И `<meta name="robots">`, и `collectSitemapEntries` (`site/src/lib/sitemap.ts`) вызывают одни и те же функции из `site/src/lib/indexability.ts`: `isLegacyRegisteredPath`, `metaRobots`/`hasNoindexRobots`, `isCityHubIndexable`, `isAzsKindIndexable` (всегда `false`), `isServiceGroupIndexable` (реестр), `isCityDriversIndexable` (реестр), `isChatIndexable` (зависит от `LEGACY_API_ORIGIN`), `isFuelPricePageIndexable` (реестр + флаги записи), `isFuelCardPageIndexable`, `isRoadPageIndexable`, `isBlogPostIndexable`, `isBlogCategoryIndexable`, `isBlogRoadPageIndexable`, `isCmsPageIndexable`; предикаты с данными конкретной записи живут рядом с этими данными: «услуга × город» — `isServiceCityIndexable` в `site/src/lib/catalog.ts`, пары «сеть × город» и бренд-хаб — `isFuelBrandCityIndexable`/`isFuelBrandHubIndexable` в `site/src/lib/fuel.ts`. Закрытая страница получает `noindex, follow`, открытая — `robots` из CMS.

Карта сайта: статические хабы из `EXISTING_HUB_ROUTES` (`/`, `/goroda`, `/ceny-na-benzin`, `/toplivnye-karty`, `/route`, `/blog`, `/voprosy`, `/partners`, `/queue`, `/drivers`, `/calculator`, `/contacts`, `/avtopomoshch`, `/azs`, `/chats`, `/chat` — последний только при живом чате); для каждого включённого города CMS — `/{city}/services`, `/{city}/ceny-na-benzin`, `/{city}/ochered-na-azs` и сам хаб `/{city}` (если `robots` города не `noindex`); по записям CMS — услуги, марки топлива, топливные карты и бренд-хабы, трассы, партнёры, кейсы, вопросы, рубрики блога, посты по `blogPostPath` (рубричные адреса), статьи «трасса» и информационные страницы. Старые `/blog/{slug}` опубликованных постов в карту не входят. Комбинации входят только из реестра: пары «топливо × город» и «сеть × город», «услуга × город» (или запись `service-city`), хабы веток `/{city}/services/{group}` и `/{city}/drivers`; `/{city}/azs/{kind}` не индексируется никогда, `/{city}/chat-voditeley{,...}` — только при живом чате. Адреса, которые отдают 301 (`/{city}/queue`, `/{city}/calculator`, `/{city}/azs`, `/{city}/about`), в карту не входят.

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
- [tasks #41](../openspec/changes/rerait-za-rulem-org-v2-marketpleis-voditelei-seo-razdely-meg-41/tasks.md) — что закрыто и что осталось в публичном сайте; [спецификация #47](../openspec/changes/sait-v2-mega-meniu-gorod-iz-url-i-cookie-gorod-v-shapke-oblo-47/design.md) — мега-меню, город из URL и cookie, рубричные адреса блога; [tasks #31](../openspec/changes/marketpleis-topliva-i-tekhpomoshchi-fastapi-monorepo-adminka-31/tasks.md) — бэкенд и админка; [change #54](../openspec/changes/kartochki-bento-i-stranitsa-posta-54/design.md) — карточки на примитивах и страница поста.
