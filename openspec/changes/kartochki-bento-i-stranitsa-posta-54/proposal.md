# Proposal

## Why

Карточки — самый частый блок сайта, и каждая секция рисует его заново. Общая оболочка `ui/Card.astro` — белый прямоугольник с обводкой 1px, где hover меняет цвет обводки на акцент (`site/src/components/ui/Card.astro:47-99`, `:58-62`), а секции держат восемь собственных реализаций: `.cases__card` (`site/src/components/home/CasesSection.astro:134`), `.partners__card` (`site/src/components/home/PartnersSection.astro:127`), `.hubs__card` (`site/src/components/home/FooterCtaSection.astro:155`), `.cta__card` (`site/src/components/home/CtaSection.astro:210`), `.services-carousel__card` (`site/src/components/home/ServicesCarousels.css:63`), `figure.review` (`site/src/components/home/ReviewsSection.astro:130`, `:264`), `.map__card` (`site/src/components/home/MapSection.astro:310`), `.faq__item` (`site/src/components/pages/FaqList.astro:35`). Объявление `border: 1px solid var(--color-border)` встречается 69 раз в `site/src/components` и `site/src/pages`: одинаковые тень, радиус и поведение расходятся по файлам, и правка пластики требует восьми правок вместо одной.

Второго акцента для подложек и подсветки нет. Палитра одноакцентная и холодная: `--color-accent: #004dc0` (`site/src/styles/global.css:64`), тёплых оттенков нет (`:49-157`), токенов мятного не существует — поиск `mint|2fbd85` по `site/src` и `docs/` пуст. Поэтому визуальная часть карточки — это либо фото, либо пустая плашка с градиентом из двух серых токенов (`site/src/components/pages/BlogCard.astro:67-79`); декоративной панели-«мокапа» (строки, график, окно, аватары) в системе нет, и сетки-«бенто» тоже: `BlogList` раскладывает карточки одной `repeat(auto-fit, minmax(290px, 1fr))` (`site/src/components/pages/BlogList.astro:23-31`).

Длинный текст при этом свёрстан по мерке 74ch: `max-width: 74ch` в `.prose` (`site/src/components/pages/Prose.astro:12-17`), `blockquote` с левой 3px-обводкой (`:65-70`), и больше ничего: стилей `span`, `img`, `figure`, `figcaption`, `hr`, `code`, `pre` в `Prose.astro` нет (файл 83 строки). Обложка и блоки рендерятся в той же узкой колонке (`site/src/components/pages/PostBody.astro:18-39`), иллюстрации внутри текста получают только глобальные `img { max-width: 100% }` (`site/src/styles/global.css:191-195`).

Разметка поста беднее того, что уже лежит в CMS: `markdown-it` собран с `html: false` (`site/src/lib/markdown.ts:11`), поэтому ни `==подсветки==`, ни цитаты-карточки, ни изображения с подписью и размерами в тексте не появятся; единственное собственное правило — линковка голых внутренних путей под флагом (`site/src/lib/markdown.ts:21-41`). Поле `banner` описано в типе поста (`site/src/lib/cms/types.ts:88`) и в фикстурах (`site/tests/fixtures/cms.ts:69`), но не выводится нигде — широкой полосы под шапкой нет. Времени чтения нет: в шапке поста только дата (`site/src/components/pages/BlogPostPage.astro:59-66`), в карточке поста — рубрика, дата и три строки описания (`site/src/components/pages/BlogCard.astro:29-46`, `:146-154`), счётчика слов и функции чтения в проекте нет (поиск `reading|readTime|wordCount` даёт только `site/src/lib/section-heading.ts:52`).

Карточку поста видно на главной и в листингах, поэтому правка карточек и правка страницы поста идут одним изменением: `BlogCard` прямо используется в `BlogList.astro:16`, а тот — в `site/src/pages/blog/index.astro:40`, `site/src/pages/blog/[slug].astro:68` и `site/src/components/home/BlogSection.astro:49`.

## What Changes

- Токены: мятная группа (`--color-mint`, `--color-mint-dark`, `--color-mint-soft`, `--color-mint-line`), градиенты (`--gradient-mint`, `--gradient-azure`, `--gradient-glow-mint`, `--gradient-glow-azure`), меры поста (`--measure-post: 1180px` — одна ширина колонки для текста и обложки) и типографика тела (`--prose-quote-size` и родственные) в `site/src/styles/global.css`; синий `#004dc0` остаётся основным акцентом.
- Примитивы карточек: `ui/Card.astro` переписывается в оболочку с `href`, `tone`, `layout`, `size` и слотами `visual`/default/`meta`; новые `ui/CardVisual.astro` (декоративная панель-«мокап»: `rows|stat|chart|avatars|window|glyph`, тон `mint|azure|dark`, `aria-hidden`) и `ui/CardGrid.astro` (bento-сетка `min`/`gap` с классами `.card-grid__wide`/`.card-grid__tall`).
- Пластика по референсу: белый тайл, радиус 24 (28 у крупных), без обводки, мягкая тень, hover — подъём на 3px и усиленная тень без смены цвета обводки.
- Восемь локальных реализаций карточек переводятся на примитивы или на их токены `--card-*`, дубли стилей удаляются: кейсы, партнёры, хабы, CTA, карточка карты и карточка поста — на `Card`/`CardVisual`, карусель услуг, отзыв (`figure`) и вопрос FAQ (`details`) — на те же токены без собственной пластики.
- Страница поста: режим `width="post"` у `Prose` — единая колонка поста шириной с обложку, текст начинается от её левой грани, крупные элементы идут по той же ширине; остальные страницы остаются в 74ch, на ≤768px колонка занимает контейнер. Шапка поста — рубрика, дата, время чтения и теги; `banner` выводится полосой под обложкой.
- Типографика тела в `Prose.astro`: абзацы 18px/1.75, первый абзац — лид, `h2` до 34px, `blockquote` — карточка-цитата с мятным градиентом и декоративной кавычкой, свои маркеры у `ul` и моно-нумерация у `ol`, карточки `figure`/`figcaption`, чипы `code` и блоки `pre`, правила `hr`, `table`, `strong`, классы `.prose-mark` и `.prose-accent`.
- Разметка: `site/src/lib/markdown.ts` при `html: false` получает правила `==…==` → `<mark class="prose-mark">`, абзац-изображение → `<figure class="prose-figure prose-bleed">` с `figcaption` из title и размерами, цитата → `<blockquote class="prose-quote">`; сырой HTML остаётся экранированным.
- Время чтения: новый `site/src/lib/reading-time.ts` (`readingTime`, `formatReadingTime`, `wordCount`) и вывод в шапке поста и в карточке.

## Capabilities

### New Capabilities

- `site-cards`: примитивы карточки, визуальной панели и bento-сетки, пластика и состояния, второй (мятный) акцент как подложка и подсветка, миграция локальных карточек, карточка поста в блоге.
- `blog-post`: единая колонка поста, типографика тела, цитаты, списки, подсветка, иллюстрации и баннер, правила markdown, время чтения, доступность и бюджет.

### Modified Capabilities

- Нет. Спецификации редизайна из #48 (`site-design-system`) ещё не применены — каталога `openspec/specs/` в репозитории нет, — поэтому требования идут новыми capability, а не в `MODIFIED Requirements`.

## Impact

- `site/src/styles/global.css` — мятная группа, градиенты, меры поста, типографика тела.
- `site/src/components/ui/Card.astro` (переписывается), новые `site/src/components/ui/CardVisual.astro` и `site/src/components/ui/CardGrid.astro`.
- `site/src/components/home/{CasesSection,PartnersSection,FooterCtaSection,CtaSection,MapSection,ReviewsSection}.astro`, `site/src/components/home/ServicesCarousels.css`, `site/src/components/pages/{FaqList,BlogCard,BlogList,Prose,PostBody,BlogPostPage}.astro`.
- `site/src/lib/markdown.ts`, новый `site/src/lib/reading-time.ts`, `site/src/lib/blog.ts` (тип `BlogCardItem`), `site/src/pages/dev/primitives.astro` (витрина примитивов).
- `site/tests/reading-time.test.ts`, `site/tests/post-typography.test.ts`, `site/tests/cards-design.test.ts` (новые), дополнение `site/tests/markdown.test.ts`.
- Новых npm-зависимостей нет; растровых ассетов в карточках не появляется.
- Проверки: `cd site && npm run check && npm run lint && npm test && npm run build`; CI-job `check:site` (`.gitlab-ci.yml:58-85`); визуальная приёмка на 1440, 1024 и 390.
- Вне скоупа: `docs/design.md` и `docs/architecture.md` правятся отдельным шагом после приёмки.
