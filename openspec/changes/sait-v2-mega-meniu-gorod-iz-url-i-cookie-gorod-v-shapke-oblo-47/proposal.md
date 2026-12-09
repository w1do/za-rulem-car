# Proposal

## Why

Публичный сайт `site/` (Astro, `output: 'server'`) работает, но семь дефектов мешают им пользоваться. Мега-меню «Все разделы» закрывается, пока курсор идёт к пункту: панель висит на `top: 100%` от липкой шапки (72 px), а триггер кончается раньше, между ними мёртвая зона ~18 px, и `display: none` гасит панель по `:hover` — выбрать пункт нельзя (`site/src/components/layout/MegaMenu.astro:46`, `:79-83`, `:91-93`, `site/src/components/layout/Header.astro:52-54`, `:64`). Триггер — ссылка без `aria-expanded` и без обработчика клика, поэтому с клавиатуры и на таче меню не открыть.

Выбор города нигде не сохраняется: `CityPicker` — список ссылок, middleware делает только 301 на канонический адрес (`site/src/components/layout/CityPicker.astro:27`, `site/src/middleware.ts:11-12`), cookie и localStorage города нет. Город из URL не читается: `/tyumen/...` открывает город, но дальше сайт о нём не помнит, а в шапке всегда зашитое «Город» (`CityPicker.astro:19`), потому что `Header` и `BaseLayout` текущий город не получают (`site/src/components/layout/BaseLayout.astro:47`, `:69`).

Блог выглядит пустым: карточка листинга — текст со стрелкой, поля картинки в `LinkItem` нет (`site/src/lib/links.ts:1-6`, `site/src/components/pages/LinkGrid.astro:17-23`), пост не рендерит `cover` и не отдаёт его в `og:image` (`site/src/pages/blog/[slug].astro:49-66`, `site/src/components/pages/PostBody.astro:15-24`), поэтому превью есть только на главной (`site/src/components/home/BlogSection.astro:33-42`) и только там, где данные непустые — а `cover` в CMS равен `null` у всех шести опубликованных постов (id 111–116).

Рубрики в CMS заполнены (категории 20–25, `primary_category_id` у постов 111–116, `path` вида `/blog/akb/<slug>`), но сайт их игнорирует: адрес поста жёстко `/blog/{slug}` (`site/src/lib/routes.ts:148-159`, `site/src/lib/blog.ts:25-27`), `/blog/akb` и `/blog/akb/<slug>` отдают 404, в листинге рубрика не показана.

Внутренние ссылки в текстах записаны голым текстом: в ответе «Сколько ждать техпомощь?» (CMS `faq` id 361) последняя строка — «Услуги — /moscow/services/tehpomosch, помощь на трассах — /route.» Рендер исправен (`site/src/lib/markdown.ts:7`), стили ссылок есть (`site/src/components/pages/Prose.astro:48-53`, `site/src/styles/global.css:116-120`) — ссылки не работают, потому что их нет в markdown.

## What Changes

- Мега-меню: единый hover-контейнер без зазора, задержка закрытия, кнопка с `aria-expanded`, открытие по клику/Enter/Space, закрытие по Escape, клику вне и повторному тапу; ссылка «Все разделы → /goroda» переезжает внутрь панели.
- Город из первого сегмента адреса: валидация по индексу публичных слагов, `Astro.locals.city`, cookie `zr_city` (Path=/, Max-Age 1 год, SameSite=Lax); на нейтральных страницах город берётся из cookie, принудительных редиректов нет.
- Шапка показывает текущий город и отмечает его в списке; городозависимые ссылки мега-меню ведут в выбранный город, без города — в нейтральные разделы.
- Блог: карточка с обложкой и рубрикой, обложка в посте, `og:image` из `cover`, плейсхолдер фиксированных пропорций; обложки шести постам подбираются через CMS.
- Посты получают рубричный адрес `/blog/{category}/{slug}`, появляются индексируемые страницы рубрик `/blog/{category}`, старые `/blog/{slug}` отдают 301; крошки и `BreadcrumbList`, бейдж рубрики, навигация по рубрикам на `/blog`.
- Контент: внутренние адреса — только markdown-ссылками с анкором; проверка голых путей в `npm run check:cms`; опциональная страховка рендера в markdown-it.
- Данные CMS: обложки постам 111–116, исправление текстов с голыми путями, пересборка sitemap — инструментами CMS, не кодом.

## Capabilities

### New Capabilities

- `site-navigation-city`: навигация шапки и мега-меню, город из URL и cookie, текущий город в шапке, городозависимые ссылки.
- `blog-content`: адреса постов по рубрикам, страницы рубрик, обложки и крошки блога, внутренние ссылки в контенте и их проверка.

### Modified Capabilities

- Нет. Изменение опирается на `za-rulem-v2` из #41, но та спецификация ещё не применена (`openspec/specs/` пуст), поэтому новые требования идут отдельными capability, а не в `MODIFIED Requirements`. Расхождение с правилом «все существующие URL 1:1» зафиксировано в `design.md` (решение 8) и в вопросах владельцу.

## Impact

- `site/src/middleware.ts`, `site/src/env.d.ts` (`App.Locals`), `site/src/components/layout/{MegaMenu,Header,CityPicker,BaseLayout,PageLayout}.astro`, `site/src/lib/{cities,catalog,navigation,routes,blog,links}.ts`.
- Новые маршруты и компоненты блога: `site/src/pages/blog/[category]/[slug].astro`, `site/src/pages/blog/[slug].astro` (резолв рубрики), `site/src/components/pages/BlogCard.astro`.
- `site/src/lib/markdown.ts`, `site/src/lib/integrity.ts`, `site/scripts/check-cms-integrity.ts`; sitemap и индексируемость (`site/src/lib/sitemap.ts`, `site/src/lib/indexability.ts`).
- Данные CMS: 6 постов (обложки, при необходимости `seo` и `json_ld` под новый адрес), ~39 текстов FAQ, страниц и постов с голыми путями, `sitemap_rebuild`.
- Проверки: `npm run check`, `npm run lint`, `npm run test` (37 файлов / 312 тестов зелёные), `npm run check:cms`, `npm run build` плюс ручной проход меню, cookie и редиректов.
