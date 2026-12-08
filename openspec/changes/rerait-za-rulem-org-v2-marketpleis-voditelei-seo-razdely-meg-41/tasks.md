# Tasks

## 1. Анализ и инвентаризация

- [x] 1.1 Разобрать sitemap-index.xml и вложенные карты: реестр всех URL, разделов и текущей перелинковки — `docs/seo/url-registry-full.csv` (1 866 URL, 47 шаблонов), `docs/seo/url-patterns.md`, `docs/seo/inventory.md`
- [x] 1.2 Проанализировать выгрузки Yandex Webmaster (запросы, страницы, позиции) и Яндекс.Метрики (трафик, поведение) — `docs/seo/webmaster-queries.csv`, `docs/seo/metrika-phrases.csv`, сводки в `inventory.md`
- [x] 1.3 Выгрузить спрос из mcp.research.panel и сопоставить с городами и услугами — прогоны 248–266, `docs/seo/semantic-core.csv` (1 330 ключей, `target_url` на каждый)
- [x] 1.4 Зафиксировать карту соответствия «старый URL → новый URL» (1:1) и список новых SEO-страниц — `docs/seo/site-structure.md` §1, §4, §9
- [ ] 1.5 Сверить модели и маршруты по backend.w1do.ru/LLM.txt и /api/docs/openapi.json
- [ ] 1.6 Зафиксировать каноническую форму URL: без завершающего слэша, корень `/`, canonical на себя, слэш-формы — в 301
- [ ] 1.7 Решить судьбу 404-шаблонов: `/{city}/ceny-na-benzin/{brand}` (216 из 348 — 404) и `/route/{road}/{from}-{to}` (все 43 — 404) — восстановить страницы при наличии данных либо 301 на ближайший hub (требует решения владельца)

## 2. Каркас Astro и дизайн-система

- [x] 2.1 Инициализировать проект на последней Astro с strict TypeScript и React-интеграцией — `site/`: Astro 7.4, `tsconfig` на `astro/tsconfigs/strictest`, `@astrojs/react` ради острова мобильного меню; npm-скрипты `dev`/`build`/`check`/`lint`/`test`/`check:cms`
- [x] 2.2 Настроить контейнер 1440 px и токены цветов, типографики, отступов — `site/src/styles/global.css` (`--container-max: 1440px`, `--container-padding: clamp(16px, 4vw, 48px)`, палитра `--color-*`, шрифт `--font-sans`, шкала `--space-1…9`, радиусы, тени), `ui/Container.astro`
- [x] 2.3 Сделать базовые UI-компоненты: кнопка, карточка, бейдж, секция, контейнер, плейсхолдер изображения — `site/src/components/ui/`: `Button`, `Card`, `Badge`, `Section`, `Container`, `ImagePlaceholder` (заглушка с `aspect-ratio` и `role="img"`)
- [x] 2.4 Настроить роутинг и реестр маршрутов для генерации sitemap — `site/src/lib/routes.ts`: функции на каждый шаблон из `site-structure.md` §2–§3, `STATIC_HUB_ROUTES` для sitemap; `trailingSlash: 'ignore'` + `site/src/middleware.ts`: со встроенным `'never'` Astro отвечает 308 раньше middleware и на легаси-адресах получается цепочка из двух переходов; страницы `index`, `404`, `robots.txt`, `sitemap-index.xml`, `sitemap.xml`, `sitemap-[page].xml`
- [x] 2.5 Подключить собственный типизированный клиент `site/src/lib/cms/*` и типизированный слой доступа к API с обработкой конверта и ошибок — свой типизированный клиент `site/src/lib/cms/*` (отдельного пакета нет — единственный потребитель `site/`): `X-Api-Key`, конверт `{data,meta}`, `CmsError`/`CmsNotFoundError` по `error.code`/`trace_id`/`details`, таймаут и ретрай одного 5xx, TTL-кэш в памяти (`CMS_CACHE_TTL_SECONDS`, по умолчанию 300 с)
- [x] 2.6 Городской slug CMS → публичный slug в Astro: общее правило `_`→`-` и шесть явных исключений — `yekaterinburg` → `ekaterinburg`, `artyom` → `artem`, `yessentuki` → `essentuki`, `velikiye_luki` → `velikie-luki`, `ozyorsk` → `ozersk`, `zheleznogorsk_kurskaya` → `zheleznogorsk` — эталон соответствия `docs/seo/city-slug-map.csv` (`public_slug,cms_id,cms_slug` для всех включённых городов CMS) — `site/src/lib/cities.ts`: `CMS_CITY_SLUGS` хранит только исключения, общий случай — `replace(/_/g, '-')`, `publicCitySlug` бросает `CitySlugError` на slug вне правила, `citySlugIndex` — `CitySlugCollisionError`, если два CMS-слага дают один адрес
- [ ] 2.7 Проверка целостности text-slug связей коллекций на сборке Astro: битый или удалённый slug (`services.faq_refs`, `service-city.service`/`city`/`faq`, `fuel-cards.partner`, `roads.regions`/`azs_list`, `partners.cities`/`services`, `faq.cities`/`services`, `cases.review`, `home-sections.items`) валит сборку, а не отдаёт 404 — `docs/seo/content-plan.md` §1 (частично: правила всех перечисленных связей реализованы в `site/src/lib/integrity.ts` и `scripts/check-cms-integrity.ts` — битый slug печатается списком и даёт exit 1 в `npm run check:cms`, в `npm run build` скрипт не входит, поэтому сборку пока не валит; `npm run check:cms` подключён в CI-джоб `check:site` (`.gitlab-ci.yml`) и выполняется при заданных `CMS_API_KEY` и `CMS_BASE_URL`, иначе шаг пропускается — переменные в GitLab ещё не заведены)

## 3. Главная страница (~15 секций)

- [ ] 3.1 Hero: заголовок под спрос, фото-плейсхолдер, карусель, CTA
- [ ] 3.2 Секция услуг: две карусели, верхний ряд вправо, нижний влево
- [ ] 3.3 Секция выбора города
- [ ] 3.4 Секция карточек партнёров со скидками через нас
- [ ] 3.5 Секция кейсов «кому и как помогли»
- [ ] 3.6 Секция статей, новостей и постов
- [ ] 3.7 Секция FAQ
- [ ] 3.8 Секции «как заказать», «почему мы», отзывы, цифры, безопасность, помощь на трассе, CTA-футер
- [ ] 3.9 Заполнить все изображения заглушками с фиксированными пропорциями (частично: `ImagePlaceholder` с `aspect-ratio` применяется только в `HeroSection`, остальные секции изображений пока не выводят)

## 4. Мега-меню и перелинковка

- [ ] 4.1 Мега-меню по услугам, городам и партнёрам из справочников API
- [ ] 4.2 Мобильная навигация с тем же составом разделов
- [ ] 4.3 Сквозные блоки перелинковки: услуга ↔ город ↔ статья ↔ партнёр

## 5. SEO-страницы городов и услуг

- [ ] 5.1 Шаблон страницы услуги: описание, цены, FAQ, доступные исполнители (частично: `site/src/pages/[city]/services/[group]/[service].astro` — описание из `intro`/`description`, цена `price_from` с `price_note` и срок `response_time_minutes`/`duration_minutes`, FAQ через `resolveFaq` и `FaqList`, метатеги `serviceCityPageMeta`; тесты `site/tests/catalog.test.ts`, `site/tests/page-seo.test.ts`; блока доступных исполнителей нет — он зависит от каталога, раздел 6)
- [ ] 5.2 Шаблон страницы города: услуги, партнёры, соседние города (частично: `site/src/pages/[city]/index.astro` — услуги города, разделы хаба, регион, JSON-LD `AutomotiveBusiness`, метатеги `cityPageMeta`; тесты `site/tests/catalog.test.ts`, `site/tests/page-seo.test.ts`; блоков партнёров и соседних городов (`service-city.related_cities`) на странице нет)
- [x] 5.3 Комбинированные страницы «город + услуга» по приоритету спроса — `site/src/pages/[city]/services/[group]/[service].astro` (`output: 'server'`), резолв `findServiceCityEntry`/`serviceCanonicalPath` в `site/src/lib/catalog.ts`; тесты `site/tests/catalog.test.ts`, `site/tests/page-seo.test.ts`; приоритет задаёт порядок наполнения `service-city` по `semantic-core.csv` (п. 12.4)
- [x] 5.4 Блог: листинг и страница материала — `site/src/pages/blog/index.astro`, `site/src/pages/blog/[slug].astro`; адреса, курсорная пагинация и canonical в `site/src/lib/blog.ts`, разметка в `site/src/lib/markdown.ts`; тесты `site/tests/blog.test.ts`, `site/tests/markdown.test.ts`
- [ ] 5.5 Включить все новые адреса в sitemap (частично: адреса `site/src/lib/routes.ts` и опубликованного CMS собирает `site/src/lib/sitemap.ts` — тест `site/tests/sitemap.test.ts`; страницы вне CMS (п. 9.8) и черновики CMS (п. 12.8) в карту пока не попадают, фактическое покрытие — п. 9.7)
- [x] 5.6 Роутер `/{city}/ceny-na-benzin/{slug}`: резолв справочников `fuel-types` и брендов с приоритетом марки топлива, 404 на неизвестный слаг — `site/src/pages/[city]/ceny-na-benzin/[slug].astro` + `resolveFuelPricePage`/`isFuelPriceBrandPageEnabled` в `site/src/lib/fuel.ts` (марка топлива приоритетнее бренда с тем же slug, `kind=card` и `price_page_enabled=false` дают 404); тест `site/tests/fuel.test.ts`

## 6. Маркетплейс: каталог исполнителей

- [ ] 6.1 Карточка исполнителя: услуги, статус доступности, рейтинг, местоположение
- [ ] 6.2 Каталог с фильтрами по услуге и городу на реальных данных API
- [ ] 6.3 Пустое состояние и состояния ошибок API (401, 402, 429, 422, 5xx)

## 7. Заявки и отклики

- [ ] 7.1 Форма создания заявки с валидацией полей и обработкой 422 по details
- [ ] 7.2 Список откликов на заявку и переход к исполнителю
- [ ] 7.3 Статусы заявки, отмена, уведомления об ошибках

## 8. Кабинеты клиента и исполнителя

- [ ] 8.1 Авторизация посетителя: login/register, хранение Bearer-токена
- [ ] 8.2 Кабинет клиента: заявки, отклики, история
- [ ] 8.3 Кабинет исполнителя: подписка, доступные заявки, отклики, история
- [ ] 8.4 Экран подписки и состояние 402 при отсутствии права тарифа

## 9. Техническое SEO

- [x] 9.1 Метатеги, Open Graph и canonical на каждой странице из модели страницы — плюмбинг сквозной: `site/src/components/Seo.astro` в `BaseLayout` ставит title, description, абсолютный canonical на себя (query отбрасывается), OG/Twitter, robots; `SITE_NOINDEX` переводит все страницы в `noindex,nofollow`; 404 отдаётся с `noindex` — проверено: 20 из 22 HTML-шаблонов в `site/src/pages/**` идут через `PageLayout` → `BaseLayout` → `Seo.astro` (`site/src/components/layout/`), а главная `site/src/pages/index.astro` и `404.astro` рендерятся напрямую через `BaseLayout`, метатеги по шаблонам считает `site/src/lib/page-seo.ts` (город, услуга, услуга в городе, блог, трасса, вопросы, партнёры, кейсы), их проверяет `site/tests/page-seo.test.ts`; главная (`site/src/pages/index.astro`) и 404 задают title/description явно; canonical строится только из маршрута — `canonicalPath` в `site/src/lib/seo.ts` принимает `seo.canonical` из CMS лишь когда он совпадает с маршрутом и печатает предупреждение `[seo]`, а пути CMS (`/cities/`, `/docs/`, `/posts/`, `/categories/`) вычищаются из JSON-LD в `sanitizeJsonLd`; 404 отдаёт `canonical={null}` (тега нет) и `noindex` (`site/src/pages/404.astro`)
- [ ] 9.2 Schema.org: LocalBusiness, Service, FAQPage, BreadcrumbList (частично: хелперы `organizationJsonLd`, `websiteJsonLd`, `automotiveBusinessJsonLd` (подтип LocalBusiness), `serviceJsonLd`, `faqPageJsonLd`, `articleJsonLd`, `breadcrumbListJsonLd` в `site/src/lib/seo.ts`; фактическое покрытие — `AutomotiveBusiness` на `site/src/pages/[city]/index.astro`, `Service` на `site/src/pages/[city]/services/[group]/[service].astro` и `site/src/pages/route/[road].astro`, `FAQPage` на `site/src/pages/index.astro` (при непустом FAQ), `site/src/pages/voprosy/[slug].astro` (при заполненном `answer_short`) и странице услуги (при FAQ), `BreadcrumbList` автоматически на всех страницах через `PageLayout` (п. 9.3); кроме перечисленного — `Organization` и `WebSite` на главной, `Article` в `site/src/pages/blog/[slug].astro` и `site/src/pages/blog/trassy/[road].astro`; не закрыто: `FAQPage` на хабе `site/src/pages/voprosy/index.astro` отсутствует, хотя листинг выводит вопрос с `answer_short`, и на страницах без FAQ-блока разметка типа не появляется вовсе)
- [x] 9.3 Хлебные крошки и их разметка — `site/src/components/layout/PageLayout.astro` рендерит `Breadcrumbs` для каждой страницы на этом макете и сам добавляет `breadcrumbListJsonLd` в JSON-LD, дубль не создаётся, если `BreadcrumbList` уже пришла в `jsonLd` (например, из `json_ld` города CMS); через `PageLayout` идут 20 из 22 HTML-шаблонов `site/src/pages/**`, без крошек только главная `site/src/pages/index.astro` и `site/src/pages/404.astro`, которые рендерятся прямо через `BaseLayout`
- [x] 9.4 Генерация sitemap.xml и robots.txt из реестра маршрутов — эндпоинты `site/src/pages/sitemap.xml.ts`, `sitemap-[page].xml.ts` (пагинация по 5 000 URL), `robots.txt.ts` (Disallow при `SITE_NOINDEX`, ссылка на sitemap); адреса берутся из `routes.ts` плюс опубликованное в CMS (`site/src/lib/sitemap.ts`), `seo_noindex` и выключенные страницы цен в карту не попадают; `/sitemap-index.xml` и `/sitemap.xml` (`site/src/pages/sitemap-index.xml.ts`, `site/src/pages/sitemap.xml.ts`) отдают sitemapindex со ссылками на `/sitemap-N.xml`, `robots.txt` (`site/src/pages/robots.txt.ts`) указывает на `/sitemap-index.xml` (`renderRobots` в `site/src/lib/sitemap.ts`)
- [ ] 9.5 Автотест сверки 1:1 всех существующих URL со старым sitemap
- [x] 9.6 Отдавать единый 301 с `/{path}/` на `/{path}`: сейчас на живом сайте 301 и 308 вперемешку — `site/src/middleware.ts` + `site/src/lib/redirects.ts`: один 301 на форму без слэша (кроме `/`), query сохраняется; `trailingSlash: 'ignore'` — со встроенным `'never'` Astro отвечает 308 раньше middleware и слэш-форма легаси-адреса уходила цепочкой из двух переходов
- [ ] 9.7 Расширить sitemap на все живые URL: сейчас 120 из 1 866 (только Тюмень), добавить городские хабы и разделы из `url-registry-full.csv` (частично: карта собирается из реестра и опубликованного CMS, включая городские хабы и «топливо × город»; фактическое покрытие 1 866 URL появится после публикации черновиков — п. 12.8)
- [ ] 9.8 Перенос 20 разделов вне CMS. Статика: `/queue`, `/{city}/queue` (canonical `/queue`), `/drivers`, `/calculator`, `/{city}/calculator`, `/avtopomoshch`, `/azs`, `/chats`, `/contacts` — страницы в `site/src/pages/**`, адреса в `site/src/lib/routes.ts` (`EXISTING_HUB_ROUTES` больше не прячет построенные хабы из sitemap). Заявки: прокси `site/src/pages/api/leads.ts` → `POST ${LEGACY_API_ORIGIN}/api/leads` с проверкой тела по контракту старого API (`_astro/submitLead.*.js`) (пределы 16 КБ тела, 8 КБ `details`, таймаут 8 с, ПДн и ключи в лог не попадают). CMS-страницы `/about`, `/privacy-policy`, `/terms`, `/testimonials`, `/pochemu-neobhodima-predoplata` рендерятся `loadPublishedPage` и отдают 404 до публикации черновиков — нужно «да» владельца (п. 12.8). Динамика: чат `/{city}/chat-voditeley{,/{fuel}}` и `/chat` — остров по протоколу Directus (`site/src/lib/legacy/chat-protocol.ts`: `/items/driver_chat_messages`, `/websocket`, `subscribe`/`subscription`, heartbeat `ping`→`pong`, публичный режим), но `api.za-rulem.org` отвечает 404 — нужен реверс-прокси или поднятый бэкенд чата; `/{city}/azs/{kind}` отдаётся с `noindex,follow` (`AZS_KIND_ROBOTS` в `site/src/lib/legacy/page-meta.ts`), `/{city}/ochered-na-azs` — пустое состояние до фазы 3 (данные очередей); `/drivers/{city}/{fuel}/{name}` — 404: профили рендерил закрытый SSR старого сайта, публичного API в HTML и бандлах нет, маршрут ждёт API профилей (фаза 3). 301 со старого сайта одним переходом (`site/src/lib/redirects.ts` + `site/src/middleware.ts`): `/route/{road}/{from}-{to}` → `/route/{road}`, `/{city}/azs` → `/{city}/azs/dorogie-zapravki`, `/{city}/about` → `/about`, хвостовой слэш — тем же 301 сразу на конечную цель, query сохраняется. Не закрыто: чат без бэкенда, профили без API, информационные страницы без публикации
- [ ] 9.9 Приёмочный обход собранной карты: 3 250 loc — каждый отвечает 200, `canonical` совпадает с `loc`, 404 без canonical и с `noindex` (обход шёл по сборке v2 на стенде; артефакта в репозитории нет — повторить после публикации черновиков п. 12.8 и переноса разделов п. 9.8)

## 10. Производительность и качество

- [ ] 10.1 React-острова с ленивой гидратацией, простые секции статическим Astro
- [ ] 10.2 Полная типизация: strict TypeScript, без any в контрактах API
- [ ] 10.3 Проверить LCP, CLS и Lighthouse на мобильных
- [ ] 10.4 Тесты маршрутов, метатегов и обработки ошибок API

## 11. Запуск и мониторинг

- [ ] 11.1 Собрать v2 на тестовом хосте с noindex и провести ревью
- [ ] 11.2 Переключить продакшен и отправить sitemap в Webmaster
- [ ] 11.3 Мониторить 4 недели позиции, визиты и конверсию в заявки
- [ ] 11.4 Держать готовым план откату при просадке трафика

## 12. CMS: коллекции и первичное наполнение

- [x] 12.1 Создать 10 коллекций и поля по модели `docs/seo/content-plan.md` §2: `services` 20, `service-city` 25, `fuel-types` 26, `fuel-cards` 27, `roads` 21, `partners` 22, `faq` 23, `cases` 1, `reviews` 24, `home-sections` 28; `roads.url_segment` исправлен на `route`
- [x] 12.2 Завести 6 категорий блога: `toplivo` 20, `road-help` 21, `akb` 22, `trassy` 23, `goroda` 24, `marketplace` 25
- [x] 12.3 Заполнить SEO 10 включённых городов CMS: title, description, canonical на публичный адрес сайта, `json_ld` (`AutomotiveBusiness` + `BreadcrumbList`), `has_seo=true` — `docs/seo/content-plan.md` §8; 2026-12-08 сверены canonical всех городов: у восьми (Санкт-Петербург, Москва, Челябинск, Казань, Новосибирск, Самара, Красноярск, Уфа) он указывал на путь CMS `https://za-rulem.org/cities/<slug>` — исправлен на публичный адрес полным набором полей через `seo_show`/`seo_update`, остальные поля (`title`, `description`, `keywords`, `robots`, OG, `twitter_card`, `json_ld`) сверены повторным `seo_show` и не изменились
- [x] 12.4 Наполнить черновиками: `services` 12, `fuel-types` 4, `fuel-cards` 15, `roads` 29, `faq` 23, `service-city` 70 (10 городов, 20 сателлитов на живые URL), `home-sections` 15; посты блога 12 (id 93–104) — `docs/seo/content-plan.md` §7
- [x] 12.5 Выставить `price_page_enabled=false` у `lukoil`, `kondor`, `tpk`, `signal`, `gazoil`: 65 URL `/{city}/ceny-na-benzin/lukoil` отдают 404, мёртвые страницы не генерируются
- [x] 12.6 Проставить `kind` в `fuel-cards`: `station` — 8 сетей АЗС, `card` — 7 карт (`docs/seo/content-plan.md` §2.4)
- [ ] 12.7 Владелец: цены и сроки услуг (`price_from`, `duration_minutes`, `response_time_minutes`), `kind` fuel-cards, данные 9 трасс (`m-2`, `m-7`, `a-290`, `a-370`, `r-23`, `r-217`, `r-256`, `r-257`, `r-258`), реальные партнёры, кейсы и отзывы, изображения (`partners`, `cases` и `reviews` не наполняются выдуманными данными — `docs/seo/content-plan.md` §7, «Статус наполнения»)
- [ ] 12.8 Публикация черновиков CMS — условие наполнения сайта (публичный read-API отдаёт только published): после «да» владельца опубликовать записи и вызвать `sitemap_rebuild`; сейчас всё в `draft`, поэтому листинги, меню городов и sitemap живут на пустых данных — сайт обязан рендериться в этом состоянии (см. design.md, решение 12); публикации подлежат не только записи коллекций, но и страницы (`/about`, `/privacy-policy`, `/terms`, `/testimonials`, `/pochemu-neobhodima-predoplata`), посты блога и категории, после публикации — `sitemap_rebuild`
- [ ] 12.9 Хаб `/{city}/services/tehpomosch` отсутствует в реестре для 10 городов CMS — новые URL, добавить в sitemap
- [x] 12.10 Включить города справочника CMS по решению владельца: включено 278 городов (было 10), из них 268 — по решению владельца; `zheleznogorsk` — Курская область (id 537, slug `zheleznogorsk_kurskaya`, `enabled=true`), старый id 208 (`zheleznogorsk`, Красноярский край) выключен; Щёкино id 989 (slug `shchyokino`, Тульская область) выключен — на живом сайте `/shchyolkino` это Щёлкино в Крыму, а не Щёкино; 17 городов, которых нет в справочнике CMS (16 городов Крыма + Щёлкино), живут в статическом словаре `site/src/lib/cities-static.ts`; публичный slug считает `site/src/lib/cities.ts` (п. 2.6), эталон соответствия — `docs/seo/city-slug-map.csv`. SEO этих городов не заполнялось (`has_seo=false`, проверено на id 537) — это работа волн наполнения (п. 5.2, 12.3)

## 13. Открытые вопросы владельцу

- [ ] 13.1 Публикация черновиков CMS — страницы, посты, коллекции; после «да» владельца вызвать `sitemap_rebuild` (п. 12.8)
- [ ] 13.2 Бэкенд чата водителей: `api.za-rulem.org` отвечает 404 на `/items/driver_chat_messages` — нужен реверс-прокси на Directus или поднятый бэкенд (п. 9.8)
- [ ] 13.3 Публичный API профилей водителей для `/drivers/{city}/{fuel}/{name}` — без него маршрут остаётся 404 (п. 9.8, фаза 3)
- [ ] 13.4 Данные `partners`, `reviews`, `cases` — реальные партнёры, отзывы и кейсы; выдуманными данными коллекции не наполняются (п. 12.7)
- [ ] 13.5 Удалить мусорную запись `cases`: id 1, slug `case-1`, title «reerfg», `status=draft` — единственная запись коллекции; удаление только после «да» (`entries_delete`)
- [ ] 13.6 Canonical CMS-страниц: сегмент адреса страниц — `/docs/<slug>`, сайт такой canonical игнорирует и строит адрес из маршрута (п. 9.1); решить, чистить ли поле в CMS, чтобы оно не расходилось с публичными адресами
