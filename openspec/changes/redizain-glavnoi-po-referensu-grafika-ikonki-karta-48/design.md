# Design

## Context

- Сайт `site/` — Astro 7, `output: 'server'`, адаптер `@astrojs/node` standalone, React-интеграция (`site/astro.config.mjs:9-16`); главная — SSR плюс острова, LCP-элемент — hero без гидрации.
- Токены живут в одном месте — `:root` в `site/src/styles/global.css:27-80`: фон, поверхности, акцент, шрифт, отступы, радиусы, контейнер 1440 и типографическая шкала. Компоненты берут только переменные (`:1-6`), смена палитры — правка одного файла.
- Главная: `homeSectionPlan` отбирает опубликованные `home-sections` по `sort` и скрывает секции без данных (`site/src/lib/home.ts:201`), `site/src/components/home/SectionRenderer.astro:30-44` раскладывает 15 `kind`; fallback-hero рисуется, только если секции `hero` в плане нет (`site/src/pages/index.astro:38`).
- Перечень `kind` дублируется в коде (`site/src/lib/cms/collections.ts:166-182`), в select CMS и в документации (`docs/seo/content-plan.md:212-228`); неизвестный `kind` пропускается с предупреждением (`site/src/lib/home.ts:46-50`).
- Иконки интерфейса — inline SVG 24×24 в `site/src/components/ui/Icon.astro:6-31`, `:42`; картинки — файлы в `site/public/media` с реестром `site/src/lib/media/assets.ts:14-57` (путь, alt, ширина, высота) и `ui/MediaImage.astro` (width/height, lazy, `priority` для первого экрана).
- Города: `City.latitude`/`longitude` — строки или `null` (`site/src/lib/cms/types.ts:96-97`), список — CMS плюс 16 статических городов Крыма и Щёлкино (`site/src/lib/cities-static.ts:18`, `mergeStaticCities` `:256`), центры пяти городов пилота — `site/src/lib/api/city-centers.ts:7-12`, публичный адрес — `routes.city(slug)` (`site/src/lib/routes.ts:39`).
- Карта — только в админке: `frontend/src/widgets/requests-map/ui/requests-map.tsx` на react-leaflet, зависимости `frontend/package.json:26`, `:30`; в `site/` Leaflet нет.
- CI сайта: `check:site` гоняет `check`, `lint`, `test`, `check:cms` (при наличии ключей) и `build` (`.gitlab-ci.yml:58-85`); Lighthouse в CI не настроен — замер ручной.

## Goals / Non-Goals

**Goals:**

- Главная повторяет референс 1:1 по сетке, палитре, типографике, графике и порядку приёмов; акцент — `#004dc0`.
- В каждой секции есть графика: иконка, иллюстрация или декоративный фон из media MCP; плоских блоков без графики не остаётся.
- На главной появляется карта всех включённых городов с переходом в город, плейсхолдер без сдвига макета.
- Порядок и состав секций по-прежнему задаёт CMS, тесты и фикстуры описывают новый `kind`.
- Lighthouse mobile: Performance ≥ 90, CLS ≤ 0.05, LCP ≤ 2.5 с; SEO и JSON-LD главной не ломаются.

**Non-Goals:**

- Задачи #41 и #47: мега-меню, город из URL и cookie, подпись города в шапке, обложки и рубрики блога — в скоуп 48 не входят.
- Фото с референса и любые чужие платные изображения; своих фото у проекта нет — место фото занимает иллюстрация в той же маске.
- Перенос карты заявок из админки, кластеризация заявок, свои тайлы и геокодирование.
- Правка моделей CMS сверх одного значения в select `kind` коллекции `home-sections`; Tailwind и вторая система токенов.
- Переверстка внутренних страниц сверх общих приёмов (чередование фонов, двухтонные заголовки, таблетки, моно-подписи).

## Decisions

1. **Токены меняются на месте, имена сохраняются.** Новые значения ложатся в существующие переменные: `--color-bg: #d5d5d5` (подложка холста), `--color-surface: #ffffff`, `--color-surface-muted: #e9eef2`, `--color-accent: #004dc0`, `--color-on-accent: #ffffff`, `--color-accent-strong: #0752c1`, `--color-accent-dark: #1a5fc6`, `--color-text: #191919`, `--color-muted: #6d7072`, `--color-border: #e0e0e0`; добавляются `--color-header: #e2e7eb`, `--color-tab: #c9cdd1`, `--color-dark: #191919`, `--color-dark-button: #3c3d3d`, `--color-icon-bg: #f0f0f0`, `--color-bar-empty: #d9d9d9`, `--color-footer-line: #0752c1`, `--color-footer-mark: #1a5fc6`, `--color-footer-text: #b2caec`, `--color-heading-dim: #9aa0a6` (только декор). Радиусы: карточки 20–24 (`--radius-lg`), фото и карта 28–32 (`--radius-xl` плюс `--radius-photo: 32px`), пилюли `999px`. *Альтернатива:* новая система `--zr-*` с параллельной миграцией 40+ компонентов — двойной источник правды на всё время переезда; отвергнуто.
2. **Холст — «лист» 1440 на подложке.** Контент ограничен `--container-max: 1440px` и живёт на `#ffffff`/`#e9eef2`, подложка `#d5d5d5` видна по краям; блоки разделены волосяными линиями 1px (`#e0e0e0`), а не тенями. Брейкпоинты — 1440 / 1024 / 768 / 390, на мобильных сетки в одну колонку. *Альтернатива:* fluid-вёрстка без контрольных точек — референс построен на сетке, а приёмка идёт скриншотами на 1440 и 390; отвергнуто.
3. **Типографика — два семейства, self-host woff2.** Заголовки — Inter Tight, фолбэк Onest, вес 500, `letter-spacing: -0.03em`, интерлиньяж 0.95–1.0, hero `clamp(44px, 7vw, 110px)`, секции `clamp(32px, 4.2vw, 64px)`. Микроподписи — JetBrains Mono, фолбэк IBM Plex Mono, верхний регистр, 11–13px, `letter-spacing: +0.04em`. Поднаборы cyrillic и latin, `font-display: swap`, preload — только файл заголовков hero. *Альтернатива:* подключение с внешнего CDN — сторонний домен в критическом пути LCP и лишняя зависимость; отвергнуто.
4. **Двухтонный заголовок — `#6d7072` и `#191919`, а не `#9aa0a6`.** Замер с референса `#9aa0a6` на белом даёт 2.64:1 — ниже порога AA 3:1 даже для крупного текста, поэтому серым в заголовке идёт `#6d7072` (4.99:1 на белом, 4.27:1 на `#e9eef2` — выше 3:1 для крупного кегля), а `#9aa0a6` остаётся в палитре только как заливка декора. *Альтернатива:* оставить `#9aa0a6` ради точности референса — противоречит ограничению «контраст AA».
5. **Мелкий моно выбирает токен по фону.** На белом — `#6d7072` (4.99:1), на `#e9eef2` и `#e2e7eb` — `#3c3d3d` (4.27:1 у `#6d7072` не проходит AA 4.5). В футере `#b2caec` на `#004dc0` — 4.45:1: им набирается только крупный текст и подписи ≥ 14pt bold, мелкий текст — `#ffffff` (7.44:1). *Альтернатива:* подкрутить сами цвета до прохождения — уводит от замеров референса; вместо этого меняется выбор токена из готовой палитры.
6. **Графика — слой, а не контент; никогда на LCP.** Градиент hero — CSS `linear-gradient` из палитры (0 байт и не конкурирует с LCP-фото), SVG-градиенты из склада (`blue-light-08`, `sky-dark-02`, `mesh-04`) — фоны секций ниже первого экрана, подключаются через `background-image` только там, где не влияют на LCP. Сетки и точки — `opacity ≤ 0.08`, россыпь инструментов — `≤ 0.06`, всегда `aria-hidden`. *Альтернатива:* один тяжёлый webp-фон на всю страницу — вес и лишний кандидат в LCP; отвергнуто.
7. **Иконки интерфейса — inline, иллюстрации — файлами.** `ui/Icon.astro` расширяется до набора в единой толщине штриха 1.5 и `currentColor`: эвакуатор, АКБ, отогрев, метка, трасса, звонок, время, гарантия, ↗, play. Ассеты media MCP (smoothproject, termicons, universal, letras) идут файлами для иллюстраций, знака-«прицела» и декора — им нужен размер и alt, а не наследование цвета. *Альтернатива:* все иконки файлами `<img>` — `currentColor` не работает, +10 запросов, толщину штриха не выровнять; отвергнуто.
8. **Ассеты — только локально, через реестр.** Скачивание по `object_key` → `site/public/media/`, svgo, запись в `lib/media/assets.ts` с шириной, высотой и русским alt, вывод через `ui/MediaImage.astro`; хотлинк webhook-URL запрещён. Лицензии наборов сверяются до коммита; для пробелов библиотеки (топливо, канистра, линейка, знак) допускаются свои SVG той же толщины. *Альтернатива:* `<img src="https://n8n.w1do.ru/...">` — внешняя зависимость, нет размеров, нет контроля кеша; отвергнуто.
9. **«Линейка» — CSS-паттерн в `ui/RulerDivider.astro`.** `repeating-linear-gradient`: штрих 1px, шаг 12px, высота 12px, цвет через `--ruler-color` (`#e0e0e0` на светлом, `rgb(255 255 255 / 0.2)` на `#191919` и в футере). *Альтернатива:* SVG-файл паттерна на каждую секцию — лишние запросы и рассинхрон толщины; свои SVG остаются для знака-«прицела» и неравномерного ритма.
10. **Декор — общие примитивы, а не копипаст по секциям.** `RulerDivider`, `MediaMask` (маска 28–32 и «стадион»), `FloatingCard` (синяя, белая, стекло), `MonoLabel` (подпись с меткой-«прицелом»), кнопка-стрелка на существующем `Button`; гигантское слово — реальный текст с `aria-hidden="true"` и `clamp(72px, 14vw, 180px)`, обрезанный контейнером. *Альтернатива:* править каждый из 15 компонентов отдельно — одинаковые правки расходятся и ломают ритм; отвергнуто.
11. **Секция карты — новый `kind: map`, данные из опубликованных городов.** `kind` добавляется в `HOME_SECTION_KINDS` (`site/src/lib/cms/collections.ts:166-182`), в ветку `site/src/components/home/SectionRenderer.astro`, в select CMS (значение поля через MCP) и в фикстуру; план скрывает секцию, если городов нет (`hasData`, `site/src/lib/home.ts:170-195`). Данные — `content.cities` (CMS плюс статика, `mergeStaticCities`), координаты из `latitude`/`longitude`, фолбэк — `CITY_CENTERS` по названию; город без координат остаётся в списке ссылок под картой, но без метки. *Альтернатива:* отдельная страница `/karta` — не решает задачу «карта на главной» и не использует CMS-порядок.
12. **Карта — React-остров на react-leaflet, как в админке.** `client:visible`, тайлы Carto Positron, метки — `divIcon` `#004dc0` с белым кольцом, активный город — синяя таблетка-подпись; клик и Enter ведут на `routes.city(slug)`. В `site/package.json` добавляются `leaflet`, `react-leaflet`, `@types/leaflet` теми же версиями, что в `frontend/` (`frontend/package.json:26`, `:30`). *Альтернатива:* статичная SVG-карта без панорамирования — дешевле, но не даёт зума и честных меток; MapLibre/Mapbox — платный ключ и лишний вес.
13. **Плейсхолдер резервирует место до гидрации.** Контейнер карты — `aspect-ratio` (1440×620 на десктопе, 4:3 на ≤ 768) плюс `min-height`; внутри статичный SVG с точками (`grid-dashed-20`), счётчик городов и список ссылок. Остров монтируется в тот же контейнер, поэтому CLS = 0; без JS плейсхолдер и ссылки остаются рабочим fallback. *Альтернатива:* skeleton после загрузки Leaflet — сдвиг макета на каждом заходе.
14. **Доступность и движение.** Видимый `:focus-visible` (2px, `#1a5fc6`) сохраняется, декоративные слои — `aria-hidden`, у меток карты `aria-label` и клавиатурный Enter, `prefers-reduced-motion` отключает автопрокрутку каруселей, параллакс и анимации карты. *Альтернатива:* оставить движение и полагаться на размер хит-зоны — противоречит ограничению §Д.

## Ассеты

Скачивать по префиксу `https://n8n.w1do.ru/webhook/assets-file?object_key=` (пути кодировать: пробел → `%20`, `/` → `%2F`), хотлинк не использовать.

- Фоны: `gradients-blue/blue light 03` → `assets/gradients/blue/blue-light-03.svg` (футер); `gradients-blue/blue light 08` → `assets/gradients/blue/blue-light-08.svg` (чередующиеся секции); `gradients-sky/sky dark 02` → `assets/gradients/sky/sky-dark-02.svg` (тёмная секция); `backgrounds-platform/mesh 04` → `assets/backgrounds/platform/mesh/mesh-04.svg` (лента и заявка); `backgrounds-grids/grid graph axes 01` → `assets/backgrounds/grids/grid-graph-axes/grid-graph-axes-01.svg` (под заголовками); `backgrounds-grids/grid dashed 20` → `assets/backgrounds/grids/grid-dashed/grid-dashed-20.svg` (плейсхолдер карты); `backgrounds-icon-sheets/tools scatter` → `assets/backgrounds/icon-sheets/tools/tools-scatter.svg` (≤ 0.06); `backgrounds-hero-patterns/polka dots` → `assets/backgrounds/hero-patterns/polka-dots.svg` (≤ 0.08).
- Декор: `decor-cta-icons/orb booking` → `assets/decor/cta-icons/orb/orb-booking.svg`; `decor-cta-icons/orb search` → `assets/decor/cta-icons/orb/orb-search.svg`; `decor-cta-icons/tile calendar` → `assets/decor/cta-icons/tile/tile-calendar.svg`.
- Иллюстрации: `technology/Phone navigation mobile location gps`; `digital-business-stroke/User Location` → `assets/illustrations/digital-business/SVG/Stroke/Titled/Work & Collaboration/User Location.svg`; `social-media/Globe map location`; `technology/Electric cars technology`.
- Иконки: `smoothproject-medium/sm car sedan v2`, `sm car suv`, `sm car electric`; `termicons-line/Delivery Truck`; `smoothproject-medium/sm map pin v2`, `smoothproject-light/sl placemarker v1`; `termicons-line/Battery 0%`; `smoothproject-medium/sm snowflake`; `smoothproject-light/sl shield check`; `universal-line/Arrow Up Right cr fr`; `termicons-line/Play cr fr`; `termicons-solid/Road`; `termicons-line/Clock 04`; `letras/Target`, `letras/Tools`; `smoothproject-medium/sm user check v2`.
- Свои SVG той же толщины: штрихи линейки (если понадобится неравномерный ритм), знак-«прицел» как лого-марка в шапке, канистра/топливо.

## Risks / Trade-offs

- **Контраст важнее точности замера.** `#6d7072` на `#e9eef2` (4.27:1) и `#b2caec` на `#004dc0` (4.45:1) не проходят AA для мелкого текста, `#9aa0a6` (2.64:1) — даже для крупного: часть мелких подписей будет темнее референса, часть серого уйдёт в декор.
- **LCP.** Hero-фото, display-шрифт и фоновые слои конкурируют за первый экран; hero-фон только CSS, preload одного шрифта, проверка Lighthouse mobile вручную.
- **CLS.** Карусели, карта и ленивые иллюстрации могут дёргать макет; все контейнеры получают `aspect-ratio`/`min-height`, карта — плейсхолдер того же размера, цель CLS ≤ 0.05.
- **Вес Leaflet и тайлов.** ~150 КБ JS+CSS и внешние тайлы; остров `client:visible` ниже первого экрана, но на быстром скролле влияет на TBT и на сторонние запросы Carto.
- **Лицензии ассетов.** Наборы termicons, smoothproject, universal, letras — разные условия; при запрете коммерческого использования место занимает свой SVG той же толщины, фото с референса не берутся вовсе.
- **Шрифты.** Два семейства по два поднабора — 4 файла; при сбое загрузки системный фолбэк меняет метрики и может сдвинуть заголовок.
- **CMS.** Значение `kind=map` в select добавляется вручную; запись до правки поля сайт пропустит с предупреждением (`site/src/lib/home.ts:46-50`), поэтому порядок работ — сначала CMS, потом запись.

## Migration Plan

1. Токены, шрифты и базовые правила в `global.css`; проверка контраста пар из решения 4–5.
2. Примитивы: `RulerDivider`, `MediaMask`, `FloatingCard`, `MonoLabel`, кнопка-стрелка; расширение `Icon.astro`.
3. Ассеты: скачать по манифесту, svgo, реестр `lib/media/assets.ts`, alt по-русски.
4. Рестайл секций главной по порядку референса; затем FAQ, блог, партнёры, кейсы, безопасность и города — те же приёмы.
5. Карта: `kind` в коде и CMS, `MapSection.astro`, остров, плейсхолдер, фикстура и тест порядка; запись в CMS после услуг.
6. Прогоны `check`, `lint`, `test`, `build`; скриншоты 1440 и 390 рядом с референсом; Lighthouse mobile.
7. Документация: `docs/design.md`, `docs/architecture.md` §4, `docs/seo/content-plan.md` §2.10.

## Open Questions

- Карта: react-leaflet с тайлами Carto Positron (рекомендация, опыт админки) или MapLibre со своим стилем?
- Чем закрывать места фото — иллюстрациями media MCP или своими SVG-композициями в маске?
- Hero-фон: CSS-градиент (рекомендация, не влияет на LCP) или SVG `blue-light-03`, как в референсе?
