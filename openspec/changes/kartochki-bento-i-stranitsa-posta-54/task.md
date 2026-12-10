# Карточки-«бенто» на общих примитивах и переработка страницы поста

- Задача: #54
- Статус: inbox
- Проект: ZaRulem
- Трекер: http://localhost:8080

## Описание

1. Карточки сайта нарисованы по-своему в каждом месте. Общая оболочка `ui/Card.astro` — белый блок с обводкой 1px, где hover меняет цвет обводки на акцент (`site/src/components/ui/Card.astro:47-99`, `:58-62`), а секции держат свои копии: `.cases__card` (`site/src/components/home/CasesSection.astro:134`), `.partners__card` (`site/src/components/home/PartnersSection.astro:127`), `.hubs__card` (`site/src/components/home/FooterCtaSection.astro:155`), `.cta__card` (`site/src/components/home/CtaSection.astro:210`), `.services-carousel__card` (`site/src/components/home/ServicesCarousels.css:63`), `figure.review` (`site/src/components/home/ReviewsSection.astro:130`, `:264`), `.map__card` (`site/src/components/home/MapSection.astro:310`), `.faq__item` (`site/src/components/pages/FaqList.astro:35`). Объявление `border: 1px solid var(--color-border)` повторяется 69 раз в `site/src/components` и `site/src/pages`.
2. Визуальной панели-«мокапа» нет ни у одного примитива: место обложки в карточке поста занимает фото 16:9 или пустая плашка с градиентом из двух токенов (`site/src/components/pages/BlogCard.astro:67-79`), строк-«скелетов», графиков и панели-«окна» в системе нет.
3. Палитра одноакцентная: синий `#004dc0` — единственный акцент (`site/src/styles/global.css:64`), тёплых оттенков нет, второго акцента для подложек, маркеров и подсветки тоже: поиск `mint|2fbd85` по `site/src` и `docs/` пуст, токенов `--color-mint*` и `--gradient-mint*` в `:root` не существует (`site/src/styles/global.css:49-157`). Правило цвета уже действует: hex- и `rgb()`-литералы в компонентах запрещены (`docs/design.md:87-89`), в коде остались четыре записи в CSS-комментариях (`site/src/components/home/HowItWorks.astro:127`, `site/src/components/home/ReviewsSection.astro:246`, `site/src/components/layout/Footer.astro:180`).
4. Страница поста узкая и почти нетипографирована: `.prose` ограничен `max-width: 74ch` (`site/src/components/pages/Prose.astro:12-17`), `blockquote` — левая обводка 3px (`:65-70`), стилей `span`, `img`, `figure`, `figcaption`, `hr` и `code`/`pre` нет вовсе; обложка и блоки лежат в той же колонке (`site/src/components/pages/PostBody.astro:18-39`).
5. Разметка поста беднее CMS: `markdown-it` собран с `html: false`, `breaks: true`, `linkify: false` (`site/src/lib/markdown.ts:11`), правил для `==…==`, цитат и изображений-`figure` нет. Поле `banner` описано в типе (`site/src/lib/cms/types.ts:88`) и в фикстуре (`site/tests/fixtures/cms.ts:69`), но не рендерится.
6. Времени чтения нет нигде: в шапке поста только дата (`site/src/components/pages/BlogPostPage.astro:59-66`), карточка поста его не показывает (`site/src/components/pages/BlogCard.astro:29-46`), поиск `reading|readTime|wordCount` даёт единственное совпадение в `site/src/lib/section-heading.ts:52` — это перенос заголовка по словам, не счётчик.
