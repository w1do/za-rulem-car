# Контент-модель и SEO-шаблоны для za-rulem.org v2

Дата: 2026-12-08. Основание: задача #41, `docs/seo/site-structure.md`, `docs/seo/semantic-core.csv`, `docs/seo/inventory.md`, `docs/seo/webmaster-queries.csv`, `docs/seo/metrika-phrases.csv`.

Источник данных — headless CMS backend.w1do.ru (задача #31). Ниже — предлагаемая модель контента и шаблоны метатегов; реализация коллекций — в #31, соответствие контрактам API фиксируется по `openapi.json`.

## 1. Общие соглашения

- У коллекции есть системные свойства: `slug` (латиница, дефисы), `url_segment` (сегмент публичного URL) и `has_entry_pages` (включена ли генерация страниц из записей).
- Публичные URL строятся по существующим шаблонам сайта (`docs/seo/url-patterns.md`, 47 шаблонов), а не по `url_segment` CMS; исключения — города (см. §8) и статьи блога: их адрес рубричный, `/blog/{рубрика}/{slug}` (§3).
- Форма URL — без завершающего слэша (проверено HEAD-запросами, `docs/seo/url-patterns.md` §3); корень сайта — `/`. Шаблоны ниже записаны сразу в этой форме, запросы со слэшем на конце отдают 301 на форму без слэша.
- Слаг коллекции в CMS — только латиница, цифры и дефис (`service-city`, `fuel-types`, `fuel-cards`, `home-sections`), подчёркиваний и точек нет.
- Полевые типы: `text`, `textarea`, `rich_text`, `number`, `money`, `boolean`, `date`, `select`, `image`, `gallery`, `file`, `link`, `color`.
- Тип `link` в CMS — строка URL (сайт партнёра, внешняя карта), а не связь с коллекцией. Связи между коллекциями хранятся в полях `text` со `slug` записи, несколько — через запятую: `services.faq_refs`, `services.related_articles`, `service-city.service`, `service-city.city`, `service-city.faq`, `service-city.related_cities`, `fuel-cards.partner`, `roads.regions`, `roads.azs_list`, `partners.cities`, `partners.services`, `faq.cities`, `faq.services`, `cases.review`, `home-sections.items`.
- Целостность этих ссылок проверяет `site/scripts/check-cms-integrity.ts` (`npm run check:cms`, правила — `site/src/lib/integrity.ts`): битый или удалённый `slug` печатается списком и даёт exit 1. В `npm run build` скрипт не входит и сборку не валит; в CI он выполняется джобом `check:site` только при заданных `CMS_BASE_URL` и `CMS_API_KEY`. Поэтому записи удаляются только после разлинковки.
- Внутренние адреса в текстах CMS (`answer` вопросов, `body` страниц, `body` и блоки постов) — только markdown-ссылки с осмысленным анкором: `[услуги техпомощи](/moscow/services/tehpomosch)`. Голый путь (`/moscow/services/tehpomosch`) — ошибка контента: `check:cms` перечисляет места (`faq/<slug>.answer`, `pages/<slug>.body`, `posts/<slug>.blocks/<id>`) и завершается с exit 1. Страховка рендера — правило markdown-it для голых путей из реестра маршрутов — выключена по умолчанию и включается флагом `SITE_MARKDOWN_AUTOLINK` (`site/src/lib/markdown.ts`); её включают только после того, как проверка данных дала ноль, иначе она маскирует ошибки редакции.
- Системные поля записи — `title`, `slug`, `seo_title`, `seo_description`: в CMS они есть у каждой коллекции и полями коллекции не заводятся.
- SEO-поля обязательны у каждой коллекции с `has_entry_pages=true`: `seo_title` (≤ 60), `seo_description` (≤ 160), `seo_h1`, `seo_canonical`, `seo_noindex`, `og_image`. Исключение — `faq`: `seo_h1` у неё не заводится, H1 страницы берётся из поля `question` (§2.7).
- Цена — только `money` (в API — целые копейки или рубли по контракту #31), сроки и расстояния — `number` с явными единицами в названии поля.
- Порядок вывода на странице задаётся `sort` (`number`) и `is_published` (`boolean`).
- В sitemap входят три источника: статические хабы (`EXISTING_HUB_ROUTES` в `site/src/lib/routes.ts`), адреса реестра старых URL (`docs/seo/url-registry-full.csv` → `site/src/lib/legacy-registry.json`, 1 866 путей) и опубликованные записи CMS. Комбинации шаблонов (пары «услуга × город», «топливо/сеть × город», хабы веток `/{city}/services/{group}`, `/{city}/drivers`) попадают в карту только со старым адресом в реестре или с записью `service-city`; `noindex`-страницы в карту не попадают — правило одно на шапку и карту, `site/src/lib/indexability.ts`.

## 2. Коллекции

Создано в CMS 2026-12-08, id коллекций: `services` 20, `service-city` 25, `fuel-types` 26, `fuel-cards` 27, `roads` 21, `partners` 22, `faq` 23, `cases` 1, `reviews` 24, `home-sections` 28. Публичные URL по-прежнему строятся по шаблонам сайта (§1), а не по `url_segment` CMS. Отдельно по `roads`: её `url_segment` исправлен с `roads` на `route` (2026-12-08), теперь он совпадает с шаблоном сайта `/route/{road}`; слаги записей (`m-4`, `m-8`, …) не менялись.

### 2.1 `services` — справочник услуг

`slug`, `url_segment = services`, `has_entry_pages = false` (страницы создаются через `service-city` и городской hub).

| Поле | Тип | Назначение |
|---|---|---|
| `name` | text | «Прикурить авто», «Замена аккумулятора» |
| `short_name` | text | для мега-меню и карточек |
| `parent_slug` | text | `tehpomosch` / `toplivo` — ветка услуги |
| `description` | textarea | 1–2 предложения для карточки |
| `body` | rich_text | описание услуги: что входит, как проходит выезд, ограничения |
| `price_from` | money | «от», выводится в карточке и сниппете |
| `duration_minutes` | number | среднее время подачи |
| `icon` | image | иконка карточки |
| `hero_image` | image | первый экран |
| `gallery` | gallery | фото работ |
| `faq_refs` | text (slug записей `faq` через запятую) | связи с `faq` (множественные) |
| `related_articles` | text (slug записей блога через запятую) | связи с записями блога |
| `seo_h1` | text | шаблон H1 для услуги без города |
| `sort` | number | порядок в меню и на hub |
| `is_published` | boolean | публикация |

### 2.2 `service-city` — сателлиты «услуга × город»

`slug = {city}-{service}` (публичный slug города, затем slug услуги), `url_segment = service-city`, `has_entry_pages = true`. Публичный адрес — по шаблону сайта `/{city}/services/{group}/{service}`, не по `url_segment`.

| Поле | Тип | Назначение |
|---|---|---|
| `service` | text (slug записи `services`) | ссылка на `services` |
| `city` | text (публичный slug города) | `moscow`, `saint-petersburg`, `ekaterinburg`, `nizhny-novgorod` — slug из адреса сайта, не CMS-slug; словарь расхождений — §8 |
| `h1` | text | `Прикурить авто в Екатеринбурге` |
| `intro` | textarea | 200–320 знаков под интент города |
| `body` | rich_text | текст страницы: зоны выезда, сроки, цены, как заказать |
| `price_from` | money | цена в городе (если отличается от базовой) |
| `price_note` | text | «выезд за город — +30 ₽/км» |
| `response_time_minutes` | number | срок подачи в городе |
| `is_available` | boolean | есть ли исполнители; при `false` — состояние «пока нет мастеров» и форма заявки |
| `faq` | text (slug 3–5 записей `faq` через запятую) | 3–5 вопросов из `faq` этого кластера |
| `related_cities` | text (slug городов через запятую) | соседние города того же региона |
| `hero_image` | image | плейсхолдер до наполнения |
| `seo_h1` | text | переопределяет шаблон |
| `seo_noindex` | boolean | снят у всех 70 записей (2026-12-08) — страницы «услуга × город» индексируются; поле остаётся для точечного закрытия |
| `sort` / `is_published` | number / boolean | порядок и публикация |

Если города уже заведены в CMS, `service-city` — единственный способ получить комбинации без дублирования городских данных.

Правило публичного slug — для всех text-связей с городами: `service-city.city`, `service-city.related_cities`, `roads.regions`, `faq.cities`, `partners.cities`, `cases.city`, `reviews.city` хранят slug из адреса сайта (`saint-petersburg`, `nizhny-novgorod`), а не CMS (`saint_petersburg`); словарь — §8.

### 2.3 `fuel-types` — марки топлива

`slug` (`ai92`, `ai95`, `ai100`, `dt`), `url_segment = ceny-na-benzin`, `has_entry_pages = true`.

| Поле | Тип |
|---|---|
| `name` | text («АИ-92») |
| `octane` | number |
| `description` | textarea |
| `icon` | image |
| `color` | color (бейдж и графики) |
| `seo_h1` | text |
| `sort` / `is_published` | number / boolean |

Внимание: `fuel-types.slug` попадает в тот же сегмент `/{city}/ceny-na-benzin/{slug}`, что и бренды АЗС (`fuel-cards`/бренды). Наборы slug-ов не пересекаются (`ai92`, `ai95`, `ai100`, `dt` против `rosneft`, `lukoil`, …), но роутер обязан проверять оба справочника.

### 2.4 `fuel-cards` — топливные карты и бренды АЗС

`slug = {brand}` (`lukoil`, `rosneft`, `tatneft`, `gazprom`, `gazpromneft`, `bashneft`, `teboil`, `irbis`, `opti`, `signal`, `kondor`, `n-1`, `tpk`, `gazoil`, `surgutneftegaz`), `url_segment = toplivnye-karty`, `has_entry_pages = true`.

| Поле | Тип | Назначение |
|---|---|---|
| `name` | text | «Лукойл» |
| `kind` | select | `card` — топливная карта, `station` — сеть АЗС |
| `description` | textarea | для листинга `/toplivnye-karty` |
| `body` | rich_text | условия, где принимают, скидки |
| `discount_percent` | number | скидка через нас |
| `card_price` | money | стоимость выпуска карты |
| `partner` | text (slug записи `partners`) | связь с `partners` |
| `logo` | image | логотип |
| `gallery` | gallery | фото АЗС/карт |
| `price_page_enabled` | boolean | генерировать ли `/{city}/ceny-na-benzin/{brand}` |
| `seo_h1` | text |
| `sort` / `is_published` | number / boolean |

`price_page_enabled` управляет страницей `/{city}/ceny-na-benzin/{brand}`: `false` закрывает её (страница-заглушка с `noindex`), `true` открывает. Флаг `false` у `kondor`, `tpk`, `signal`, `gazoil`; `true` у 11 записей — восьми сетей (`rosneft`, `lukoil`, `tatneft`, `gazprom`, `gazpromneft`, `bashneft`, `teboil`, `surgutneftegaz`) и карт `irbis`, `opti`, `n-1`. Страницу цен города получают только сети (`kind=station`): у `kind=card` цен по городу нет, её городская страница остаётся `noindex, follow`, а индексируется бренд-хаб `/ceny-na-benzin/{brand}` (`isFuelPriceBrandPageEnabled`, `isFuelBrandCityIndexable`, `isFuelBrandHubIndexable` в `site/src/lib/fuel.ts`). У `lukoil` страница цен открыта — флаг `true` (2026-12-08), текст карточки объясняет, где смотреть цены; мёртвые страницы цен четырёх карт не открываются.

Наполнение 2026-12-08 — `kind`: `station` у `rosneft`, `lukoil`, `tatneft`, `gazprom`, `gazpromneft`, `bashneft`, `teboil`, `surgutneftegaz`; `card` у `irbis`, `opti`, `kondor`, `tpk`, `signal`, `n-1`, `gazoil` (деление карт и сетей требует подтверждения владельцем). Марок АИ-98 и газа в `fuel-types` нет: ни спроса, ни живых URL под них не нашлось, страницы под них не заводим.

### 2.5 `roads` — трассы

`slug = {road}` (`m-1` … `m-12`, `a-113` … `a-370`, `r-21` … `r-504`), `url_segment = route`, `has_entry_pages = true` (две страницы: `/route/{road}` и `/blog/trassy/{road}`).

| Поле | Тип |
|---|---|
| `name` | text («М-8 Холмогоры») |
| `code` | text (`m-8`) |
| `length_km` | number |
| `regions` | text (slug городов/регионов через запятую) |
| `route_body` | rich_text (помощь на дороге: что делаем, сроки, км) |
| `fuel_body` | rich_text (наличие топлива, заправки, цены) |
| `azs_list` | text (slug записей `fuel-cards` через запятую) |
| `map` | link (внешняя карта/схема) |
| `hero_image` | image |
| `route_seo_title` / `route_seo_description` / `route_seo_h1` | text / textarea / text — SEO первой страницы `/route/{road}` |
| `fuel_seo_title` / `fuel_seo_description` / `fuel_seo_h1` | text / textarea / text — SEO второй страницы `/blog/trassy/{road}` |
| `sort` / `is_published` | number / boolean |

Две пары SEO-полей обязательны, потому что у трассы две страницы с разным интентом: помощь на дороге (`route_*`) и наличие топлива (`fuel_*`). Один общий `seo_h1` их не обслуживает, `canonical` тоже разный — на свой URL.

При этом `seo_canonical` в записях `roads` не заполняется: canonical для `/route/{road}` и `/blog/trassy/{road}` вычисляет сайт из своего шаблона, поле остаётся только для ручных исключений. `length_km` пуст у всех 29 записей — источника нет. У 9 трасс (`m-2`, `m-7`, `a-290`, `a-370`, `r-23`, `r-217`, `r-256`, `r-257`, `r-258`) нет и `name` с `regions`: до получения источника от владельца поля остаются пустыми, шаблоны подставляют `{code}`, а не выдуманное название.

### 2.6 `partners` — партнёры со скидками

`slug`, `url_segment = partners`, `has_entry_pages = true` (карточки `/partners/{slug}` — новый шаблон).

| Поле | Тип |
|---|---|
| `name` | text |
| `logo` | image |
| `description` | textarea |
| `body` | rich_text |
| `discount` | text («−15 % на шиномонтаж») |
| `cities` | text (slug городов через запятую) | города присутствия |
| `services` | text (slug записей `services` через запятую) |
| `site_url` | link |
| `phone` | text |
| `gallery` | gallery |
| `seo_h1` | text |
| `sort` / `is_published` | number / boolean |

### 2.7 `faq` — вопросы и ответы

`slug`, `url_segment = voprosy`, `has_entry_pages = true` (`/voprosy/{slug}` — новый шаблон).

| Поле | Тип |
|---|---|
| `question` | text (он же H1 страницы) |
| `answer_short` | textarea (для блока на hub и в Schema.org) |
| `answer` | rich_text |
| `cluster` | select (`dostavka-topliva`, `tehpomosch-na-doroge`, `ceny-na-benzin`, `ocheredi-na-azs`) |
| `cities` | text (slug городов через запятую, если ответ зависит от города) |
| `services` | text (slug записей `services` через запятую) |
| `sort` / `is_published` | number / boolean |

`seo_title` и `seo_description` у `faq` — системные поля записи; коллекция их не заводит, как и `seo_h1`: H1 страницы — это поле `question`.

`cluster` — select из четырёх значений. Маппинг кластеров `semantic-core.csv` на значение поля: `faq-dostavka-topliva` → `dostavka-topliva`; все `svc-*` → `tehpomosch-na-doroge`; `hub-ceny`, `ceny-fuel`, `ceny-brand` → `ceny-na-benzin`; `hub-queue`, `hub-ochered-city` → `ocheredi-na-azs`.

### 2.8 `cases` — кейсы «кому и как помогли»

`slug`, `url_segment = cases`, `has_entry_pages = true` (`/cases/{slug}` — новый шаблон под секцию главной и перелинковку).

| Поле | Тип |
|---|---|
| `city` | text (slug города) |
| `service` | text (slug записи `services`) |
| `problem` | textarea |
| `solution` | rich_text |
| `result` | textarea |
| `price` | money |
| `duration_minutes` | number |
| `date` | date |
| `photos` | gallery |
| `review` | text (slug записи `reviews`) |
| `is_published` | boolean |

Название кейса — системный `title`, SEO — системные `seo_title`/`seo_description`. В коллекции остались два поля старой заглушки: `name` (id 2, text) и `image` (id 3, image) — не удалены, сайт их игнорирует, новое наполнение идёт в `title`.

### 2.9 `reviews` — отзывы

`slug`, `url_segment = reviews`, `has_entry_pages = false` (выводятся блоками на главной, страницах услуг и городов).

| Поле | Тип |
|---|---|
| `author` | text |
| `city` | text (slug города) |
| `service` | text (slug записи `services`) |
| `rating` | number (1–5) |
| `text` | textarea |
| `date` | date |
| `source` | select (`site`, `yandex`, `2gis`, `vk`) |
| `source_url` | link |
| `photo` | image |
| `is_published` | boolean |

Для Schema.org `AggregateRating` нужны минимум 3 отзыва на страницу и явное согласие на публикацию.

### 2.10 `home-sections` — секции главной (16)

`slug`, `url_segment = home-sections`, `has_entry_pages = false`.

| Поле | Тип |
|---|---|
| `subtitle` | textarea |
| `kind` | select (`hero`, `services`, `map`, `cities`, `partners`, `cases`, `blog`, `faq`, `how_it_works`, `why_us`, `reviews`, `numbers`, `safety`, `road_help`, `cta`, `footer_cta`) |
| `layout` | select (`grid`, `carousel`, `list`, `split`) |
| `body` | rich_text |
| `items` | text (slug услуг, городов, партнёров, кейсов или статей через запятую) |
| `image` | image |
| `background_color` | color |
| `sort` | number |
| `is_published` | boolean |

Заголовок секции — системный `title`. Порядок главной в CMS: hero 10, услуги 20, карта городов 25, города 30, помощь на трассе 40, как заказать 50, почему мы 60, цифры 70, безопасность 80, партнёры 90, кейсы 100, отзывы 110, блог 120, FAQ 130, CTA 140, футер-навигация 150. Опубликованы все 16 записей (16/16); порядок и состав задаёт `sort`, секция без данных в план не попадает (`site/src/lib/home.ts:205-223`), неизвестный `kind` пропускается с предупреждением. Надзаголовок секции полем не задаётся: подписи («Услуги», «Трасса», «Почему мы») зашиты в компонентах, в CMS меняется только `title`.

`kind=map` — карта городов, ставится сразу после услуг (`sort` 25, запись CMS 488). Значение `map` есть в `settings.options` поля `kind`; в коде — `HOME_SECTION_KINDS` (`site/src/lib/cms/collections.ts:166-184`) и ветка `SectionRenderer`. Секция даёт внутренние ссылки на все 294 города сайта (277 из CMS плюс 17 статических): сервер рендерит пять крупнейших по населению карточек, полный список уезжает JSON-индексом в HTML и фильтруется полем «Город или область» — совпадений не больше 24, остальные уходят в подпись «и ещё N городов»; без JavaScript видны те же пять ссылок и ссылка «Все города» на `/goroda`. Метки острова ведут на те же `/<city>/`, без завершающего слэша. Новых полей CMS секция не требует: `title`, `subtitle`/`body` и коллекция `cities` уже есть, население берётся из `population`.

Консоль главной чистая: единственный ресурс, который раньше давал 404, — `/favicon.ico`; теперь в `head` стоит `<link rel="icon" type="image/svg+xml" href="/favicon.svg">` (`site/src/components/layout/BaseLayout.astro:83`), файл лежит в `site/public/favicon.svg` и отдаётся статикой.

Секция услуг — одна запись `kind=services` с `layout=carousel`: `items` задаёт порядок услуг, а два ряда и их направления (техпомощь вправо, топливо влево) зашиты в `site/src/components/home/ServicesSection.astro` и `ServicesCarousels.tsx`; тексты карточек берутся из коллекции `services`, а не дублируются в записи.

Что это даёт SEO: один `h1` на главной (в hero), `h2` в каждой секции, JSON-LD `Organization` + `WebSite` + `FAQPage` из тех же 8 вопросов, что раскрываются в видимых `details` блока FAQ (`site/src/components/home/FaqSection.astro:19`), canonical и `og:image` по умолчанию — `/media/og-default.png` 1200×630 (`media.openGraph.default`, `site/src/components/Seo.astro:51-54`). Двухтонные заголовки — один `h2` с двумя `span`, поэтому запрос не рвётся на две строки для поиска и читалок. Витрина примитивов `/dev/primitives` в продакшен-сборке отвечает 404, несёт `noindex` в обоих режимах и в sitemap не входит.

## 3. Категории блога и план постов

Категории блога заведены в CMS (id/slug): 20 `toplivo` — топливо и цены, 21 `road-help` — помощь на дороге, 22 `akb` — аккумулятор и мороз, 23 `trassy` — трассы и заправки, 24 `goroda` — города и очереди, 25 `marketplace` — водители и маркетплейс. Сегмент постов в CMS — `blog`, CMS строит путь записи как `/blog/{основная категория}/{slug}`, и сайт v2 отдаёт пост по этому же адресу: `/blog/{рубрика}/{slug}`, canonical на себя, `Article` в JSON-LD. У каждой рубрики, кроме `trassy`, есть страница-листинг `/blog/{рубрика}` с canonical на себя и `BreadcrumbList`; в sitemap она входит, если `is_index` и robots рубрики без `noindex`. Неизвестная рубрика отдаёт 404. Старый короткий адрес `/blog/{slug}` отдаёт один 301 (query сохраняется) на рубричный; пост без основной рубрики остаётся на `/blog/{slug}`. Рубрика `trassy` — исключение: её посты живут на страницах трасс `/blog/trassy/{road}`, где `slug` поста равен коду трассы (`m-4`), адрес сначала резолвится как трасса, а отдельного хаба `/blog/trassy` нет — он отдаёт 404. Совпадение слага поста рубрики `trassy` со слагом трассы ловит `npm run check:cms` и завершается с ошибкой.

Таблица ниже — план тем. У снятых старых статей в колонке «Адрес» стоит прежний короткий адрес, который теперь отдаёт 301; у новых — слаг, а публичный адрес сайт собирает по рубрике (`primary_category_id`), поэтому у опубликованных постов он вида `/blog/akb/{slug}`. Фактические адреса — в CMS (`path`), например `/blog/akb/pochemu-mashina-ne-zavoditsya-v-minus-30`.

| # | Тема | Целевой ключ (источник) | Кластер | Тип | Адрес | Ссылки на hub |
|---|---|---|---|---|---|---|
| 1 | Как правильно прикурить автомобиль | как правильно прикуривать автомобиль — 31 344 (панель 261) | `blog-kak-pravilno-prikurit-avtomobil` | инфо | `/blog/kak-pravilno-prikurit-avtomobil` — 301 на живой пост | `/{city}/services/tehpomosch/prikurit-avto` |
| 2 | Как выбрать аккумулятор | как выбрать аккумулятор (панель 261) | `blog-kak-vybrat-akkumulyator` | инфо | `/blog/kak-vybrat-akkumulyator` — 301 на живой пост | `/{city}/services/tehpomosch/zamena-akkumulyatora` |
| 3 | Почему не заводится авто в мороз | отогрев авто — 35 показов, 1 клик (ВМ) | `blog-pochemu-ne-zavoditsya-avto-v-moroz` | инфо | `/blog/pochemu-ne-zavoditsya-avto-v-moroz` — 301 на живой пост | `/{city}/services/tehpomosch/otogrev-avto` |
| 4 | Где найти бензин: очереди 2026 | очередь на азс, цены на бензин | `blog-gde-nayti-benzin-ocheredi-2026` | инфо | `/blog/gde-nayti-benzin-ocheredi-2026` — 301 на живой пост | `/{city}/ceny-na-benzin`, `/queue` |
| 5 | Доставка бензина: где найти топливо | доставка бензина — 62 125 (панель 258) | `blog-dostavka-benzina-gde-nayti-toplivo` | коммерция | `/blog/dostavka-benzina-gde-nayti-toplivo` — 301 на живой пост | `/{city}/services/toplivo/podvoz-benzina` |
| 6 | Дефицит топлива в Сочи: что делать | дефицит бензина (панель 258/259) | `blog-deficit-topliva-sochi-chto-delat` | инфо | `/blog/deficit-topliva-sochi-chto-delat` — 301 на живой пост | `/sochi/ceny-na-benzin`, `/sochi/services/toplivo` |
| 7 | Чат водителей: где бензин в Тюмени | чат водителей тюмень | `blog-gde-benzin-tyumen-chat-voditeley` | инфо | `/blog/gde-benzin-tyumen-chat-voditeley` — 301 на живой пост | `/tyumen/chat-voditeley` |
| 8 | Взаимовыручка на дороге | помощь на дороге — 40 113 (панель 260) | `blog-pochemu-vazhna-vzaimovyruchka-na-doroge-tyumen` | инфо | `/blog/pochemu-vazhna-vzaimovyruchka-na-doroge-tyumen` — 301 на живой пост | `/tyumen/services/tehpomosch` |
| 9 | Сколько бензина в бензовозе | сколько бензина в бензовозе — 63 027 (панель 259) | `blog-skolko-benzina-v-benzovoze` | инфо (новый) | `skolko-benzina-v-benzovoze` | `/{city}/services/toplivo/podvoz-benzina` |
| 10 | Как сэкономить бензин | как сэкономить бензин (панель 258/259) | `blog-kak-sekonomit-benzin` | инфо (новый) | `kak-sekonomit-benzin` | `/{city}/ceny-na-benzin` |
| 11 | Что делать, если авто сломалось в дороге | помощь на дороге <город> (ВМ, 225 показов) | `blog-chto-delat-esli-avto-slomalos-v-doroge` | инфо (новый) | `chto-delat-esli-avto-slomalos-v-doroge` | `/{city}/services/tehpomosch` |
| 12 | Бензин на трассе М-4 «Дон»: где заправиться | наличие бензина на заправках трасса м1 — 3 показа, 2 клика (ВМ) | `road` / `road-blog` | инфо (новый) | `/blog/trassy/m-4` — страница трассы | `/route/m-4` |

Снятые статьи старого блога (`/blog/evakuator-tyumen-kak-vybrat` и остальные ключи `LEGACY_BLOG_POSTS`, `site/src/lib/redirects.ts`) отдают 301 на тематически близкий живой пост и в перелинковку из услуг не выводятся: эвакуатора в перечне услуг проекта нет. Из 12 постов плана опубликовано 6; адреса остальных остаются в плане, пока материал не готов.

## 4. SEO-шаблоны по типам страниц

Правила: `title` ≤ 60 знаков, `description` ≤ 160, `h1` — один на страницу и содержит город и услугу; брендовые и «чужие» сущности в title не ставим первыми.

| Тип страницы | title (шаблон / пример) | description | h1 |
|---|---|---|---|
| Главная `/` | `Техпомощь и доставка топлива — заказ онлайн` / 43 | `Выездная техпомощь и доставка бензина и дизеля: прикурить, отогреть, заменить АКБ, привезти топливо. Заявка онлайн, исполнители рядом.` (134) | `Помощь на дороге и топливо с доставкой` |
| Город `/{city}` | `Помощь на дороге в {Городе} — техпомощь и топливо` / `Помощь на дороге в Екатеринбурге — техпомощь и топливо` (54) | `Техпомощь и доставка топлива в {Городе}: прикурить, отогреть, АКБ, бензин и дизель. Цены, исполнители, отзывы, чат водителей.` (125) | `Помощь на дороге в {Городе}` |
| Hub услуги `/{city}/services/tehpomosch` | `Техпомощь в {Городе}: выезд 24/7, цены и вызов` / `Техпомощь в Челябинске: выезд 24/7, цены` (40) | `Техпомощь на дороге в {Городе}: прикурить, отогреть, заменить аккумулятор, вытащить лебёдкой, автоэлектрик. Время подачи и цены.` (128) | `Техпомощь на дороге в {Городе}` |
| Hub топлива `/{city}/services/toplivo` | `Доставка бензина в {Городе} — от {цена} ₽` / `Доставка бензина в Новосибирске — от 500 ₽` (42) | `Привезём бензин АИ-92, АИ-95, АИ-100 и дизель к дому, в гараж или на трассу в {Городе}. Цена и время подачи до заказа.` (118) | `Доставка топлива в {Городе}` |
| Услуга × город `…/{service}` | `{Услуга} в {Городе} — вызов мастера 24/7` / `Прикурить авто в Ижевске — вызов мастера 24/7` (45) | `{Услуга} в {Городе}: выезд за {время} минут, цена от {цена} ₽, работаем круглосуточно. Оставьте заявку — исполнитель приедет.` | `{Услуга} в {Городе}` (пример: `Прикурить авто в Ижевске`) |
| Марка топлива × город `/{city}/ceny-na-benzin/{fuel}` | `Цены на АИ-95 в {Городе} на сегодня` / `Цены на АИ-95 в Таганроге на сегодня` (36) | `Актуальные цены на АИ-95 в {Городе}: средняя по городу и по АЗС, динамика за неделю, где дешевле заправиться.` | `Цены на АИ-95 в {Городе}` |
| Бренд × город `/{city}/ceny-na-benzin/{brand}` | `Цены на бензин {Бренд} в {Городе} сегодня` / `Цены на бензин Лукойл в Воронеже сегодня` (40) | `Цены АИ-92, АИ-95 и ДТ на АЗС {Бренд} в {Городе}: таблица по заправкам, обновление ежедневно, сравнение с другими сетями.` | `Цены на бензин {Бренд} в {Городе}` |
| Цены в городе `/{city}/ceny-na-benzin` | `Цены на бензин в {Городе} на сегодня — АЗС` / `Цены на бензин в Калининграде на сегодня` (40) | `Цены на бензин и дизель в {Городе} по всем АЗС на сегодня: средняя, минимальная, динамика. Очереди и наличие топлива.` | `Цены на бензин в {Городе} на сегодня` |
| Чат водителей `/{city}/chat-voditeley` | `Чат водителей {Города}: где бензин и очереди` / `Чат водителей Рязани: где бензин и очереди` (42) | `Чат водителей {Города}: где есть бензин, очереди на АЗС, обстановка на дорогах. Пишут водители города, без регистрации.` | `Чат водителей {Города}` |
| Трасса `/route/{road}` | `Помощь на дороге {Трасса}: выезд 24/7` / `Помощь на дороге М-8: выезд 24/7` (32) | `Техпомощь и доставка топлива на трассе {Трасса}: км, ближайшие города, время подачи, цены. Круглосуточно.` | `Помощь на дороге {Трасса}` |
| Трасса (топливо) `/blog/trassy/{road}` | `Бензин на трассе {Трасса}: заправки и цены` / `Бензин на трассе М-8: заправки и цены` (37) | `Наличие бензина и дизеля на трассе {Трасса}: АЗС по километрам, цены, очереди, объезды и где заправиться ночью.` | `Бензин на трассе {Трасса}` |
| Топливная карта `/toplivnye-karty/{brand}` | `Топливная карта {Бренд}: условия и скидка` | `Топливная карта {Бренд}: условия выпуска, где принимают, скидка через za-rulem.org, отзывы водителей.` | `Топливная карта {Бренд}` |
| Рубрика блога `/blog/{category}` | `{Рубрика}: статьи и разборы` / `Аккумулятор и мороз: статьи и разборы` | `Статьи рубрики «{Рубрика}»: инструкции, разборы и советы для водителей — что делать в дороге и как не переплатить.` | `{Рубрика}` |
| Статья `/blog/{category}/{slug}` | `{Заголовок}: инструкция и цены` / `Почему машина не заводится в −30: причины и порядок` (51) | `{1–2 предложения по интенту}` + ссылка на услугу в тексте | `{Заголовок}` |
| FAQ `/voprosy/{slug}` | `{Вопрос} — ответ` / `Можно ли заказать бензин на дом` (31) | `{Короткий ответ на вопрос + условие заказа в вашем городе}` | `{Вопрос}` |
| Каталог городов `/goroda` | `Города — техпомощь и доставка топлива` | `Все города, где работают исполнители za-rulem.org: техпомощь, топливо, цены на бензин, чат водителей.` | `Города` |

`h1` на существующих страницах уже нарушает правило: `/{city}/services` → «Мои услуги», `/blog` → «Блог». В v2 — `Услуги в {Городе}` и `Блог о топливе и помощи на дороге`.

## 5. Примеры title/description по реальным запросам

| Запрос (источник) | Страница | title | description (начало) |
|---|---|---|---|
| `прикурить авто ижевск` — 139 показов (ВМ) | `/izhevsk/services/tehpomosch/prikurit-avto` | `Прикурить авто в Ижевске — вызов мастера 24/7` | `Прикурить автомобиль в Ижевске: выезд за 20–40 минут, цена от 800 ₽…` |
| `доставка бензина новосибирск` — 19 показов (ВМ) | `/novosibirsk/services/toplivo/podvoz-benzina` | `Подвоз бензина в Новосибирске — АИ-92, АИ-95` | `Привезём бензин к дому, в гараж или на трассу в Новосибирске…` |
| `купить бензин с доставкой` — 29 762 (панель 265) | `/{city}/services/toplivo` | `Доставка бензина в {Городе} — заказ онлайн` | `Купить бензин с доставкой в {Городе}: цена известна до заказа…` |
| `цена на бензин в курганской области роснефть` — 7 показов, 2 клика (ВМ) | `/kurgan/ceny-na-benzin/rosneft` | `Цены на бензин Роснефть в Кургане сегодня` | `Цены АИ-92, АИ-95 и ДТ на АЗС Роснефть в Кургане…` |
| `чат водителей рязани` — 42 показа (ВМ) | `/ryazan/chat-voditeley` | `Чат водителей Рязани: где бензин и очереди` | `Водители Рязани пишут, где есть бензин…` |
| `наличие бензина на заправках трасса м1` — 3 показа, 2 клика (ВМ) | `/blog/trassy/m-1` | `Бензин на трассе М-1: заправки и цены` | `Заправки на М-1 по километрам, наличие топлива…` |
| `можно ли заказать бензин на дом` — 13 визитов (Метрика) | `/voprosy/dostavka-topliva` | `Можно ли заказать бензин на дом` | `Да, если есть исполнитель в городе: заявка, цена до выезда…` |
| `отогрев авто` — 35 показов, 1 клик (ВМ) | `/blog/akb/pochemu-mashina-ne-zavoditsya-v-minus-30` | `Почему машина не заводится в −30: причины и порядок` | `Аккумулятор, густое масло, замёрзшее топливо и влага в проводке…` |

## 6. Schema.org по типам

| Тип страницы | Разметка |
|---|---|
| Главная, город | `Organization` (или `LocalBusiness` при наличии адреса), `WebSite`, `BreadcrumbList`, `FAQPage` при блоке FAQ |
| Услуга × город | `Service` + `LocalBusiness`/`AutomotiveBusiness`, `BreadcrumbList`, `FAQPage`, `Offer` (`price_from`) |
| Цены на бензин | `Dataset` или `Table`-контент + `BreadcrumbList`; `AggregateOffer` не используем без реальных цен по АЗС |
| Трасса | `Service`, `FAQPage`, `BreadcrumbList` |
| Топливная карта | `Product` + `Offer` (цена выпуска), `BreadcrumbList` |
| Статья | `BlogPosting`, `BreadcrumbList`; `FAQPage` при блоке вопросов |
| FAQ | `FAQPage`, `BreadcrumbList` |
| Отзывы | `Review` внутри `Organization`/`Service`; `AggregateRating` — только при ≥ 3 отзывах на страницу |

Города — `AdministrativeArea` и `GeoCoordinates` из справочника `cities`.

## 7. Правила заполнения и приёмки

1. Любая страница с `has_entry_pages=true` без `seo_title` не публикуется — шаблон подставляет значение, но поле остаётся редактируемым.
2. `seo_noindex=true` — точечное исключение: ставится, когда страницу нельзя показывать в индексе (нет данных, дубль canonical). Для `service-city` правило ранней итерации «закрывать всё без цен и исполнителей» отменено: у всех 70 записей флаг снят, страницы индексируются.
3. `description` не дублируется между городами: подставляются город, цена и срок подачи из `service-city`.
4. Внутренние ссылки на hub обязательны в каждом сателлите (поле `related_*` — не пустое).
5. Изображения — из реестра `site/src/lib/media/assets.ts` (53 файла в `site/public/media`: 52 SVG и `og-default.png`): путь, alt, ширина и высота; выводит `MediaImage`, пропорции держатся до загрузки, замена файла не требует правок вёрстки.
6. Заголовки из текущего топа не меняем там, где страница уже в топ-10 (см. `avg_position` в `semantic-core.csv`): сначала фиксируем текущий title в CMS, потом улучшаем.

### Статус наполнения на 2026-12-08

Опубликовано в CMS: `faq` 23, `services` 12, `service-city` 70, `roads` 29, `fuel-cards` 15, `fuel-types` 4 (`ai92`, `ai95`, `ai100`, `dt`), `home-sections` 16 (16/16, последняя — `kind=map`), `reviews` 12 (демо), `partners` 8 (демо), `cases` 3 (демо). Посты блога — 6 опубликованных из 12 в плане §3. Страницы — 5: `/about`, `/privacy-policy`, `/terms`, `/testimonials`, `/pochemu-neobhodima-predoplata`; ещё две (`glossary`, `knowledge`) остаются черновиками и публичным API не отдаются.

`service-city` — 10 городов: хабы `toplivo` и `tehpomosch`, услуги `avtoelektrik`, `vyezdnoy-master` и `vyezdnoy-shinomontazh` для всех 10, плюс 20 сателлитов на живые URL старого сайта. `seo_noindex` снят у всех 70 записей — страницы «услуга × город» индексируются и входят в sitemap.

Коллекции и страницы опубликованы, публичный read-API отдаёт записи, поэтому листинги, меню городов и sitemap собираются на реальных данных. `reviews`, `partners`, `cases` — демонстрационные наборы: реальные отзывы, партнёры и кейсы ждут данных владельца, выдуманные за реальные не выдаются.

Пустые поля, требующие данных владельца: `price_from`, `duration_minutes`, `response_time_minutes`, `card_price`, `discount_percent`, все `image` / `gallery` / `og_image`.

## 8. Расхождение: города CMS и URL сайта

CMS хранит справочник городов с url-сегментом `cities` → `cities/<slug>` (адрес API и админки). Включено 278 городов (2026-12-08): 10 городов первой волны — Москва, Санкт-Петербург, Новосибирск, Екатеринбург, Казань, Нижний Новгород, Челябинск, Красноярск, Самара, Уфа — и 268 по решению владельца, включая Тюмень, Сочи, Пермь, Волгоград, Воронеж, Краснодар, Рязань, Астрахань, Архангельск; остальные города справочника лежат выключенными (`enabled=false`). SEO-поля заполнены у 10 городов первой волны, у остальных `has_seo=false` — это волны наполнения. Существующий сайт и весь реестр URL используют `/{city}` (например `/tyumen/chat-voditeley`), и в Вебмастере 297 городов жили именно по этому шаблону.

SEO-поля `title`, `description`, `canonical` и `json_ld` городов в CMS заполнены (`has_seo=true`): canonical — уже на публичный адрес сайта (`https://za-rulem.org/ekaterinburg`), разметка — `AutomotiveBusiness` + `BreadcrumbList`.

Решение:

- **CMS — источник данных**, её `url_segment=cities` не меняем: это адрес API и админки, а не публичный URL.
- **Фронтенд v2 маршрутизирует по старому шаблону `/{city}`**, каталог `cities` маппится в корневой сегмент. В реестре маршрутов Astro правило должно быть явным (`cities` → `/{slug}`), иначе города уедут на `/cities/moscow` и потеряют органику с 1 756 URL Вебмастера.
- **Slug города в CMS не всегда совпадает с публичным** — в трёх случаях из десяти пишется подчёркиванием: `saint_petersburg`, `yekaterinburg`, `nizhny_novgorod`. Сайт обязан маппить CMS-slug в публичный через словарь, а не через `replace('_', '-')`.
- Проверка после сборки: автотест «для каждого включённого города из CMS публичный URL = `/{slug}` и отдаёт 200» (§9.5 задач #41).

Маппинг CMS → сайт (10 городов):

| Город | Slug CMS | Публичный slug | URL |
|---|---|---|---|
| Москва | `moscow` | `moscow` | `/moscow` |
| Санкт-Петербург | `saint_petersburg` | `saint-petersburg` | `/saint-petersburg` |
| Новосибирск | `novosibirsk` | `novosibirsk` | `/novosibirsk` |
| Екатеринбург | `yekaterinburg` | `ekaterinburg` | `/ekaterinburg` |
| Казань | `kazan` | `kazan` | `/kazan` |
| Нижний Новгород | `nizhny_novgorod` | `nizhny-novgorod` | `/nizhny-novgorod` |
| Челябинск | `chelyabinsk` | `chelyabinsk` | `/chelyabinsk` |
| Красноярск | `krasnoyarsk` | `krasnoyarsk` | `/krasnoyarsk` |
| Самара | `samara` | `samara` | `/samara` |
| Уфа | `ufa` | `ufa` | `/ufa` |

Семь совпадают 1:1, три расходятся. `default_city` в CMS = `yekaterinburg` → на сайте `/ekaterinburg`; если сайт возьмёт настроенный город из настроек CMS, он попадёт на публичный адрес только через словарь.

Дополнительное расхождение: в локальном `backend/app/common/settings.py` список городов короче — `Москва,Санкт-Петербург,Казань,Екатеринбург,Новосибирск` (5 городов). Справочник городов для SEO должен быть один; какой из двух источников основной — фиксируется при сверке контрактов с #31.
