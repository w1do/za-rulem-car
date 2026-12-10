# Tasks

## 1. Токены и палитра

- [x] 1.1 Добавить мятную группу в `:root`: `--color-mint: #2fbd85`, `--color-mint-dark: #14875d`, `--color-mint-soft: #e6faf1`, `--color-mint-line: #bfeeda` — `site/src/styles/global.css:73-82`; синий `--color-accent` остался основным акцентом, мятный в `--color-accent*` не попал, контрастные пары записаны комментарием (`:70-78`)
- [x] 1.2 Добавить градиентные токены `--gradient-mint` (`#e9fbf2 → #f7fefb → #ffffff`), `--gradient-azure` (`#e8f0ff → #f4f8ff → #ffffff`), `--gradient-glow-mint`, `--gradient-glow-azure` — `site/src/styles/global.css:83-86`; в компонентах используются только `var(--gradient-*)`, литералов нет (`site/tests/cards-design.test.ts:154-158`)
- [x] 1.3 Добавить меру поста: `--measure-post: 1180px` — одна ширина колонки для текста и обложки — `site/src/styles/global.css:111-112`; на 1440 колонка и обложка 1180, элементов шире колонки нет
- [x] 1.4 Добавить типографику тела: `--prose-font-size: 1.125rem` (18px), `--prose-line-height: 1.75`, `--prose-quote-size: clamp(20px, 2vw, 26px)` — `site/src/styles/global.css:112-114`; лид и заголовки статьи заданы слэмпами прямо в `Prose.astro:53-75` (`21–22`, `26–34`, `22–24`), секционные токены в теле не применяются
- [x] 1.5 Добавить пластику карточек: `--card-radius: var(--radius-lg)`, `--card-radius-feature: 28px`, `--card-padding`, `--card-gap`, `--card-border`, `--card-shadow`, `--card-shadow-hover`, `--card-lift: -3px`, `--card-visual-radius: 18px`, `--card-mock-*` — `site/src/styles/global.css:88-107`; карточка `size="lg"` берёт 28, обычная — 24, мокап — 18
- [x] 1.6 Проверить правило цвета: в `site/src/components` и `site/src/pages` нет hex- и `rgb()`-литералов вне допустимых исключений — `docs/design.md:87-89`; `grep -rnE '#[0-9a-fA-F]{3,8}' src/components src/pages` даёт три CSS-комментария и `#000` в `mask-image` таблицы (`site/src/components/pages/Prose.astro:370-371`)

## 2. Примитивы карточек

- [x] 2.1 Переписать `ui/Card.astro` в оболочку: `href`, `tone: surface|tint|dark`, `layout: visual-top|text-top|plain`, `size: md|lg`, необязательные `title` и `icon`, слоты `visual`/default/`meta`, корень `article`, при `href` — `a` — `site/src/components/ui/Card.astro:19-80`; пропса `as` нет: оболочки `details` и `figure` берут пластику токенами
- [x] 2.2 Сделать пластику карточки: `--card-border` волоском, радиус 24/28, `--card-shadow`, hover — `translateY(var(--card-lift))` и `--card-shadow-hover` без смены цвета обводки — `site/src/components/ui/Card.astro:82-180`; в CSS нет `border-color: var(--color-accent)` на hover (`site/tests/cards-design.test.ts:132-143`)
- [x] 2.3 Сделать `ui/CardVisual.astro`: шесть вариантов (`rows`, `stat`, `chart`, `avatars`, `window`, `glyph`), три тона (`mint`, `azure`, `dark`), градиент и блик из токенов, пилюли и линии из `--card-mock-*` — `site/src/components/ui/CardVisual.astro:9-24`, `:143-195`; панель `aria-hidden="true"`, `pointer-events: none`, без текста и `<img>`, высота от 168/190px
- [x] 2.4 Сделать `ui/CardGrid.astro`: `min` (по умолчанию 290) и `gap`, `grid-template-columns: repeat(auto-fit, minmax(min(100%, <min>px), 1fr))` — `site/src/components/ui/CardGrid.astro:9-24`; `.card-grid`, `.card-grid__wide`, `.card-grid__tall` объявлены глобально (`site/src/styles/global.css:352-385`): `wide` — две колонки на ≥980px, `tall` — две строки с отменой на ≤767px
- [ ] 2.5 Вывести примитивы на витрину `/dev/primitives` — `site/src/pages/dev/primitives.astro:71-160`; страница не пополнена блоками `Card`/`CardVisual`/`CardGrid`, поэтому задача остаётся открытой
- [x] 2.6 Проверить прежних потребителей `Card`: исполнители, калькулятор, очередь, чаты, 404, авто-помощь — `site/src/components/api/ExecutorCard.astro:3`, `site/src/components/pages/CalculatorContent.astro:6`, `site/src/components/pages/QueueContent.astro:5`, `site/src/pages/chats.astro:6`, `site/src/pages/404.astro:4`, `site/src/pages/avtopomoshch.astro:6`; `npm run check` без ошибок, `title`/`icon` работают, исполнителю добавлена панель `avatars`

## 3. Миграция карточек секций

- [x] 3.1 Перевести кейсы: `Card` в `card-grid`, первый тайл `size="lg"` с `CardVisual variant="rows"` и `card-grid__wide`, `.cases__card` и его hover удалены — `site/src/components/home/CasesSection.astro:45-83`, `:128-136`
- [x] 3.2 Перевести партнёров: `Card` с иконкой в круге `--color-mint-soft`, `.partners__card` и hover удалены — `site/src/components/home/PartnersSection.astro:51-63`
- [x] 3.3 Перевести хабы футерной ленты: `Card href`, `.hubs__card`, его `:hover` и `.hubs__card:hover .hubs__arrow` удалены — `site/src/components/home/FooterCtaSection.astro:93-102`
- [x] 3.4 Перевести CTA-карточку: `Card tone="tint" size="lg"`, сетка переехала в `.cta__grid`, `.cta__card` остался только позиционирующей обёрткой — `site/src/components/home/CtaSection.astro:40-101`, `:213-223`, `:344`, `:365`
- [x] 3.5 Перевести карточку карусели услуг: React-остров собирает пластику из тех же токенов `--card-*`, собственные `border-radius`/`:hover`-обводка удалены, тень и подъём — из `--card-shadow-hover`/`--card-lift` — `site/src/components/home/ServicesCarousels.css:63-110`; дубли и `tabIndex` не тронуты
- [x] 3.6 Перевести карточку карты: `Card` внутри позиционирующей обёртки `.map__float`, плавающее положение и `--shadow-pop` больше не нужны — `site/src/components/home/MapSection.astro:82-91`, `:313-321`
- [x] 3.7 Перевести вопрос FAQ на пластику тайла: `.faq-block :global(.faq__item)` берёт `--card-*`, открытый вопрос меняет тень, а не цвет обводки; маркер раскрытия — мятный — `site/src/components/home/FaqSection.astro:103-126`; базовые стили `site/src/components/pages/FaqList.astro:35-48` на внутренних страницах остались — вынесено в 11.2
- [x] 3.8 Перевести отзыв: `figure.review` остался `figure` с якорем и `figcaption`, пластика — у `.review__card` из `--card-*`, добавлены мятная пилюля оценки и аватар с инициалами — `site/src/components/home/ReviewsSection.astro:141`, `:284-310`; стрелки и `scroll-snap` работают
- [x] 3.9 Посчитать результат миграции: `border: 1px solid var(--color-border)` в `site/src/components` и `site/src/pages` — 60 вхождений вместо 69, все вне карточек (поля, таблицы, меню, `Block`); у карточек секций не осталось собственных `border-radius` + `box-shadow` наборов

## 4. Карточка поста и листинги

- [x] 4.1 Собрать `BlogCard` из `Card` + `CardVisual`: обложка 16:9 с `width`/`height` в слоте `visual`, без обложки — `CardVisual variant="chart" tone="azure"` — `site/src/components/pages/BlogCard.astro:25-42`, `:68-78`; пустой серой плашки нет (`site/tests/cards-design.test.ts:225-232`)
- [x] 4.2 Перевести мету на слот `meta`: рубрика — мятная пилюля над заголовком, в подписи дата, время чтения и ↗; заголовок в две строки с растянутой ссылкой, описание в три — `site/src/components/pages/BlogCard.astro:44-65`, `:87-153`; ссылка рубрики остаётся кликабельной поверх ссылки заголовка
- [x] 4.3 Расширить `BlogCardItem` полем `readingMinutes` и заполнить его в `postReadingMinutes` по `body` и блокам — `site/src/lib/blog.ts:140-169`; пустой пост даёт `null`, карточка подпись не выводит
- [x] 4.4 Перевести `BlogList` на `CardGrid` — `site/src/components/pages/BlogList.astro:13-20`; карточки на 1440, 1024 и 390 не разъезжаются
- [x] 4.5 Проверить все места вывода карточки поста: главная, листинг, рубрика — `site/src/components/home/BlogSection.astro:49`, `site/src/pages/blog/index.astro:40`, `site/src/pages/blog/[slug].astro:68`; пустой список по-прежнему не рисует секцию

## 5. Страница поста: шапка, обложка, баннер

- [x] 5.1 Переделать шапку поста: маршрут отдаёт собственный слот `header` в `PageLayout` (`site/src/components/layout/PageLayout.astro:57-68`), шапка состоит из пилюли рубрики, `h1` до 56px, лида и мета-строки «дата · время чтения · теги» — `site/src/components/pages/BlogPostPage.astro:62-89`, `:94-166`; дата в `<time datetime>`, разделители — CSS-псевдоэлемент, а не литералы
- [x] 5.2 Вывести теги подписями без ссылок: маршрута тега в `site/src/lib/routes.ts` нет, поэтому теги идут строкой через запятую отдельным элементом мета-строки — `site/src/components/pages/BlogPostPage.astro:82-86`; в заголовки они не попадают
- [x] 5.3 Вывести `banner` полосой под обложкой в `PostBody`: `aspect-ratio: 16 / 5`, `max-block-size` 240px (160px на ≤768), `object-fit: cover`, `loading="lazy"`, ширина колонки поста, радиус `--card-radius` (0 на мобиле) — `site/src/components/pages/PostBody.astro:12-21`, `:39-51`, `:84-118`; без `banner` пустого контейнера нет
- [x] 5.4 Перевести обложку на ширину колонки: `inline-size: min(100%, var(--measure-post))`, 16:9 сохраняется, по её левой грани начинается текст — `site/src/components/pages/PostBody.astro:25-38`, `:74-82`; на 1440 обложка не выходит за контейнер и грузится как LCP (`loading="eager"`, `fetchpriority="high"`)
- [x] 5.5 Проверить блоки поста: `h2` блока идёт по ширине колонки поста, блоки без текста не рисуются — `site/src/components/pages/PostBody.astro:52-61`, `:92-107`; на 1024 и 390 колонка одна

## 6. Типографика тела

- [x] 6.1 Задать базу: `.prose` — 74ch в режиме `text`, `.prose--post` — ширина колонки поста и 18px/1.75 из токенов — `site/src/components/pages/Prose.astro:33-51`; текстовая страница остаётся узкой (`site/tests/post-typography.test.ts:34-49`)
- [x] 6.2 Сделать лид: первый абзац статьи `clamp(21px, 1.6vw, 22px)` цветом `--color-text` (не `--color-text-soft`), только при `leadFirst` и `width="post"` — `site/src/components/pages/Prose.astro:53-59`; без пропса лида нет (`site/tests/post-typography.test.ts:51-58`)
- [x] 6.3 Настроить заголовки статьи: `h2` `clamp(26px, 2.6vw, 34px)`, `h3` `clamp(22px, 1.9vw, 24px)`, отступы `--space-6`/`--space-5` — `site/src/components/pages/Prose.astro:61-75`; секционных 48px в тексте нет
- [x] 6.4 Переделать цитату: карточка `--gradient-mint` с радиусом `--card-radius`, кегль `--prose-quote-size` (20–26px), декоративная `«`, источник с тире — `.prose-quote__source` моно 13px; левая обводка удалена, карточка идёт по ширине колонки — `site/src/components/pages/Prose.astro:167-222`, `:185-188`
- [x] 6.5 Переделать списки: `ul` — мятная точка `--color-mint` без `disc`, вложенный уровень мельче и `--color-mint-dark`; `ol` — `counter` с моно-цифрой в мятной пилюле `--color-mint-soft`/`--color-mint-dark` — `site/src/components/pages/Prose.astro:90-160`; маркеры не попадают в текст для скринридера
- [x] 6.6 Добавить инлайн-стили: `code` — чип на `--color-surface-muted`, `pre` — блок с `--radius-md` и `overflow-x: auto`, `hr` — `--color-border`, `strong` — 600, таблица — карточка `.prose-table` с зеброй и `min-inline-size: 560px` (прокрутка с маской на ≤768) — `site/src/components/pages/Prose.astro:250-348`, `:368-372`, `site/src/lib/markdown.ts:30-31`; длинный код прокручивается внутри блока
- [x] 6.7 Сделать `figure`/`figcaption`: карточка с `--card-radius` и `--card-shadow`, картинка на всю ширину, подпись моно 13px `--color-muted` по центру — `site/src/components/pages/Prose.astro:224-248`; картинка идёт по ширине колонки, на ≤768 — 100%

## 7. Разметка markdown

- [x] 7.1 Добавить правило `==текст==` → `<mark class="prose-mark">`: inline-правило `prose_mark` перед `emphasis` — `site/src/lib/markdown.ts:40-59`, `:20`, `:27-28`; в `fence` и `code_inline` правило не срабатывает (`site/tests/markdown.test.ts`)
- [x] 7.2 Добавить правило изображения: абзац из одного изображения → `<figure class="prose-figure prose-bleed">` с `<img loading="lazy" decoding="async">` и `<figcaption>` из title — `site/src/lib/markdown.ts:99-156`; размеры выставляются заглушкой `1200×800` (`:11-12`, `:135-136`), реестр `lib/media/assets.ts` не подключён — вынесено в 11.1
- [x] 7.3 Добавить класс цитате: `blockquote` получает `prose-quote`, последний абзац с тире — `prose-quote__source` — `site/src/lib/markdown.ts:61-92`; текст цитаты не переписывается
- [x] 7.4 Сохранить безопасность: `html: false` на месте, сырые теги экранируются, автолинковка под флагом не конфликтует с новыми правилами — `site/src/lib/markdown.ts:19`, `:215-230`, `site/tests/markdown.test.ts:9-13`; тест на экранирование зелёный
- [x] 7.5 Проверить, что правила не задваивают разметку: `figure` не оборачивается в `<p>`, таблица получает одну обёртку `.prose-table`, `==` не остаётся в выводе — `site/src/lib/markdown.ts:23-33`, `:99-116`; ручной рендер поста с подзаголовком, списком, цитатой, картинкой, таблицей и подсветкой даёт ожидаемый HTML
- [x] 7.6 Убедиться, что новых зависимостей нет: `site/package.json` не изменён, `markdown-it` остаётся единственным парсером — `site/package.json:20-43`; `git diff site/package.json` пуст

## 8. Время чтения

- [x] 8.1 Сделать `site/src/lib/reading-time.ts`: `wordCount`, `readingTime` (180 слов/мин, `Math.ceil`, минимум 1), `formatReadingTime` → «5 мин чтения» — `site/src/lib/reading-time.ts:8-69`; функции не зависят от Astro и покрыты тестом
- [x] 8.2 Считать слова Unicode-aware: `\p{L}\p{N}` с флагом `u`, вычитаются фенсы, инлайн-код, адреса ссылок, HTML-теги и маркеры заголовков, списков, цитат — `site/src/lib/reading-time.ts:13-55`; 900 слов дают 5 минут, пустой текст — 1 (`site/tests/reading-time.test.ts:10-46`)
- [x] 8.3 Вывести время чтения в шапке поста по тексту поста (`body` + `blocks`) — `site/src/components/pages/BlogPostPage.astro:30-31`, `:81`; у поста с блоками и без блоков число не 0 и не `NaN`
- [x] 8.4 Вывести время чтения в карточке поста из `BlogCardItem.readingMinutes`, `null` — подписи нет — `site/src/components/pages/BlogCard.astro:22`, `:61-65`; карточка без даты не оставляет висеть разделитель

## 9. Доступность и бюджет

- [x] 9.1 Проверить декоративный слой: `CardVisual` `aria-hidden="true"` без заголовков, текста и `<img>`, декоративная кавычка — псевдоэлемент; у карточки-ссылки доступное имя — заголовок — `site/src/components/ui/CardVisual.astro:22-25`, `site/tests/cards-design.test.ts:146-165`
- [x] 9.2 Проверить контраст: `--color-mint` на белом 2.40:1 используется только как подложка, маркер и подсветка; мятный текст — `--color-mint-dark` на белом 4.51:1; текст цитаты `--color-text` на градиенте 16.17–16.36:1 — `site/src/styles/global.css:70-86`, `site/src/components/pages/Prose.astro`; на `--color-mint-soft` у `--color-mint-dark` 4.15:1 — ниже AA для мелкого, вынесено в 11.3
- [x] 9.3 Проверить фокус: карточка-ссылка, пилюля тега и `summary` FAQ сохраняют общий `:focus-visible` — `site/src/styles/global.css:271-274`; обход клавишей Tab видит каждую карточку и вопрос
- [x] 9.4 Проверить `prefers-reduced-motion`: подъём карточки отключается (`transform: none`), общий блок глушит анимации и переходы — `site/src/components/ui/Card.astro:186-190`, `site/src/styles/global.css:386-401`; при включённой настройке карточка не двигается, ссылки работают
- [x] 9.5 Проверить картинки: обложка — `loading="eager"` и `fetchpriority="high"`, баннер и обложки карточек — `loading="lazy"`, у всех `width`/`height` и `decoding="async"` — `site/src/components/pages/PostBody.astro:25-51`, `site/src/components/pages/BlogCard.astro:31-39`; в разметке нет картинки без размеров

## 10. Тесты, сборка и CI

- [x] 10.1 Написать `site/tests/reading-time.test.ts`: 180 слов/мин и `ceil`, минимум 1, кириллица и латиница, код и HTML не считаются, `formatReadingTime` — файл 59 строк (`site/tests/reading-time.test.ts:1-59`); тест падает при смене скорости или округления
- [x] 10.2 Написать `site/tests/post-typography.test.ts`: узкий режим 74ch, широкая колонка равна ширине обложки, лид, цитата без левой линейки, списки, mark, таблица-карточка, обложка-LCP, баннер, шапка и мета — `site/tests/post-typography.test.ts:34-181`; проверки читают исходники и рендерят `Prose`
- [x] 10.3 Написать `site/tests/cards-design.test.ts`: токены карточек, bento-классы, `Card`/`CardGrid`/`CardVisual`/`BlogCard` через `experimental_AstroContainer`, отсутствие обводки-акцента на hover, `aria-hidden` панели, отсутствие литералов в `CardVisual` — `site/tests/cards-design.test.ts:1-280`
- [x] 10.4 Дополнить `site/tests/markdown.test.ts`: `==…==` → `mark`, изображение → `figure`/`figcaption`/размеры, `blockquote.prose-quote` и источник, таблица в `.prose-table`, код не размечается — `site/tests/markdown.test.ts`; автолинковка под флагом осталась зелёной
- [x] 10.5 `cd site && npm run check` — 0 ошибок `astro check` и TypeScript
- [x] 10.6 `cd site && npm run lint` — 0 ошибок ESLint, включая `.astro` и `.ts`
- [x] 10.7 `cd site && npm test` — 55 файлов, 590 тестов, все зелёные; три новых файла включены
- [x] 10.8 `cd site && npm run build` — сборка проходит, `prebuild` пересобирает реестр; страница поста в собранном виде содержит `figure`, `prose-mark` и время чтения
- [ ] 10.9 Прогнать CI-job `check:site` — `.gitlab-ci.yml:58-85`; job в CI на этом изменении не запускался (локально `check:cms` не выполнялся: нет ключа CMS)
- [ ] 10.10 Визуальная приёмка на 1440, 1024 и 390: карточки главной, блога и статьи, цитата, списки, совпадение границ текста и обложки, иллюстрация и баннер — `/`, `/blog`, `/blog/<slug>`; скриншотов в репозитории нет, подтверждения кодом нет

## 11. Открытые хвосты

- [ ] 11.1 Подключить реестр `site/src/lib/media/assets.ts` к правилу изображений вместо заглушки `1200×800` — `site/src/lib/markdown.ts:11-12`, `:135-136`; картинка из `/media/...` должна получать настоящие `width`/`height`, неизвестная — заглушку; проверка: тест `markdown.test.ts` на размеры из реестра
- [ ] 11.2 Перевести вопросы на внутренних страницах на пластику тайла: базовые `.faq__item` и `.faq__item[open]` в `site/src/components/pages/FaqList.astro:35-48` всё ещё держат `border: 1px solid var(--color-border)` и акцент на открытии, а `FaqList` используется в калькуляторе, очереди, каталоге водителей и ценах на бензин (`site/src/components/pages/CalculatorContent.astro:63`, `QueueContent.astro:150`, `site/src/pages/drivers/index.astro:178`, `site/src/pages/ceny-na-benzin/[brand].astro:108`); проверка: `grep` по `border-color: var(--color-accent)` в `FaqList` пуст
- [ ] 11.3 Довести до AA мятный текст на `--color-mint-soft`: у `--color-mint-dark` там 4.15:1 — ниже 4.5:1 для мелкого кегля; затронуты пилюля рубрики поста 11px (`site/src/components/pages/BlogPostPage.astro:107-120`) и цифры `ol` в тексте (`site/src/components/pages/Prose.astro:146-160`); варианты — затемнить `--color-mint-dark`, сменить фон пилюли на белый или взять `--color-text`; проверка: расчёт контраста в `docs/design.md`
