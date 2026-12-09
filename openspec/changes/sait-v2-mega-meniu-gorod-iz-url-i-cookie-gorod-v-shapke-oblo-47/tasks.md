# Tasks

## 1. Мега-меню

- [x] 1.1 Переделать панель мега-меню в единый hover-контейнер без зазора: `padding-block-start` панели плюс мостик `.mega::before`, позиционирование от `.mega`, `visibility` + `opacity` вместо `display: none` — `site/src/components/layout/MegaMenu.astro:79-93`; курсор от триггера до пункта не выходит из контейнера и панель не гаснет
- [x] 1.2 Добавить задержку закрытия ~150 мс по `mouseleave` с отменой по `mouseenter`/`focusin` — `site/src/components/layout/MegaMenu.astro` (скрипт компонента); кратковременный выход курсора не закрывает панель
- [x] 1.3 Заменить триггер-ссылку на `<button type="button" aria-expanded aria-controls>` с открытием по клику, Enter и Space и закрытием по Escape, клику вне и повторному тапу — `site/src/components/layout/MegaMenu.astro:13-18`; меню управляется с клавиатуры, фокус возвращается на кнопку
- [x] 1.4 Перенести ссылку «Все разделы → /goroda» внутрь панели — `site/src/components/layout/MegaMenu.astro`; городской хаб остаётся доступным из меню, кнопка на него больше не ведёт
- [x] 1.5 Проверить, что липкая шапка не перекрывает панель и мобильная версия не регрессирует — `site/src/components/layout/Header.astro:52-54`, `:64`, `site/src/styles/global.css`; панель выше контента и не ломает `MobileMenu`

## 2. Город из URL и cookie

- [x] 2.1 Объявить `App.Locals` с `city: { slug: string; name: string } | null` — `site/src/env.d.ts`; тип доступен в страницах и layout без приведения
- [x] 2.2 Определять город в middleware: первый сегмент против индекса публичных слагов (`citySlugIndex`, `mergeStaticCities`) после `canonicalRedirect`, писать `locals.city` — `site/src/middleware.ts:11-12`; `/tyumen/...` даёт город Тюмень, `/no-such-city` остаётся 404 без cookie
- [x] 2.3 Ставить cookie `zr_city` (Path=/, Max-Age 1 год, SameSite=Lax, HttpOnly) только при смене города и не ставить на нейтральных страницах без города — `site/src/middleware.ts`; лишних `Set-Cookie` в ответах нет
- [x] 2.4 Читать город из cookie на нейтральных страницах и игнорировать неизвестный слаг — `site/src/middleware.ts`; `/` после `/tyumen` знает город, мусорная cookie не даёт ошибок и не подставляется
- [x] 2.5 Не добавлять редиректов и `Vary: Cookie`: canonical, robots и sitemap от cookie не зависят — `site/src/middleware.ts`, `site/src/lib/seo.ts:39-48`; ответ роботу без cookie совпадает с ответом без города
- [x] 2.6 Тест middleware на cookie и город по шаблону существующего — `site/tests/middleware.test.ts:3-15`; покрыты: известный слаг, неизвестный слаг, cookie, отсутствие повторного `Set-Cookie`

## 3. Текущий город в шапке и городозависимые ссылки

- [x] 3.1 Прокинуть город из `Astro.locals.city` через `BaseLayout` → `Header` → `CityPicker` — `site/src/components/layout/BaseLayout.astro:47`, `:69`, `site/src/components/layout/Header.astro:39`, `site/src/components/layout/PageLayout.astro:45-52`; текущий город доходит до шапки на всех страницах обоих layout-ов
- [x] 3.2 Показать название города в подписи пикера и отметить выбранный город в списке — `site/src/components/layout/CityPicker.astro:19`, `:27`, `cityLabel` (`site/src/lib/cms/content.ts:202-204`); подпись «Тюмень» вместо «Город», у текущего пункта `aria-current="page"`
- [x] 3.3 Строить мега-меню с текущим городом: `buildMegaMenu(content, citySlug)` для услуг, цен и очередей — `site/src/lib/navigation.ts:36`, `:51`, `:72`; городские ссылки ведут в выбранный город, а не в `ekaterinburg`
- [x] 3.4 Оставить нейтральными ссылки без городской страницы («Автопомощь на карте», «Все города») и задать фолбэки без города: `/goroda`, `/ceny-na-benzin`, `/queue` — `site/src/lib/navigation.ts:79`, `site/src/lib/redirects.ts:91-92`; ни одна ссылка меню не ведёт на 301 и не даёт 404
- [x] 3.5 Тесты навигации: город меняет адреса, без города — нейтральные — `site/tests/routes.test.ts`, новый `site/tests/navigation-city.test.ts`; покрыты оба режима и отсутствие мёртвых адресов

## 4. Обложки блога (код)

- [x] 4.1 Сделать карточку поста с обложкой: `img` с width/height из `cover`, `loading="lazy"`, `decoding="async"`, `alt`, бейдж рубрики, плейсхолдер 16:9 при пустом `cover` — новый `site/src/components/pages/BlogCard.astro`; листинг показывает превью и рубрику
- [x] 4.2 Перевести листинг блога на карточки — `site/src/pages/blog/index.astro:24-29`, `:45-52`; вместо `LinkGrid` выводятся `BlogCard`, данные берутся из `posts` с `cover` и категорией
- [x] 4.3 Вывести обложку в посте и отдать её в `og:image` — `site/src/pages/blog/[slug].astro:49-66`, `site/src/components/pages/PostBody.astro:15-24`, проп `image` (`site/src/components/layout/PageLayout.astro:45-52`, `site/src/components/Seo.astro:35-37`); `og:image` поста — его обложка, без обложки — `media.openGraph.default`
- [x] 4.4 Оставить главную на тех же данных и убрать расхождение с листингом — `site/src/components/home/BlogSection.astro:33-42`; карточки главной и блога используют один компонент или один тип данных
- [x] 4.5 Тест карточки и `og:image` — `site/tests/blog.test.ts`, `site/tests/page-seo.test.ts`; у поста с обложкой `og:image` не `og-default`, у поста без обложки — плейсхолдер и `og-default`

## 5. Рубрики блога и адреса постов

- [x] 5.1 Добавить в реестр маршрутов `blogCategory(slug)` и рубричный адрес поста — `site/src/lib/routes.ts:148-159`; `/blog/{category}` и `/blog/{category}/{slug}` строятся функциями, `blogRoad` не меняется
- [x] 5.2 Строить адрес поста из `primary_category_id` с запасным вариантом `categories[]` и фолбэком `/blog/{slug}` для поста без рубрики — `site/src/lib/blog.ts:25-27`; посты 111–116 получают адреса `/blog/toplivo/…`, `/blog/akb/…` и т. п., пост рубрики `trassy` остаётся на `/blog/trassy/{road}`
- [x] 5.3 Отдавать 301 со старого `/blog/{slug}` на рубричный адрес, не ломая `LEGACY_BLOG_POSTS` — `site/src/pages/blog/[slug].astro:17-28`, `site/src/lib/redirects.ts:21-32`, `:44-46`; один переход, query сохраняется, удалённые статьи по-прежнему уходят на живой пост
- [x] 5.4 Страница поста по новому адресу — новый `site/src/pages/blog/[category]/[slug].astro`; `/blog/akb/<slug>` отдаёт 200, canonical на себя, `Article` в JSON-LD
- [x] 5.5 Резолвить односегментный `/blog/{x}`: известная рубрика — листинг, иначе пост и 301/404, без второго динамического файла на той же глубине — `site/src/pages/blog/[slug].astro`; `/blog/akb` — 200, `/blog/trassy/{road}` — 200 из статического маршрута трасс
- [x] 5.6 Сделать листинг рубрики индексируемым: мета из модели страницы, крошки, фильтр-навигация по рубрикам на `/blog` — новый `blogCategoryPageMeta` в `site/src/lib/page-seo.ts:257`, `:266`, `site/src/pages/blog/[slug].astro`; рубрика в индексе, canonical на себя
- [x] 5.7 Показать рубрику в карточке и хлебные крошки в посте «Главная → Блог → Рубрика → Пост» с `BreadcrumbList` — `site/src/components/pages/BlogCard.astro`, `site/src/pages/blog/[category]/[slug].astro`, `site/src/components/layout/PageLayout.astro`; крошки и разметка совпадают
- [x] 5.8 Включить рубрики и новые адреса постов в sitemap и закрыть старые — `site/src/lib/sitemap.ts:137-149`, `site/src/lib/indexability.ts:124-132`; карта содержит `/blog/{category}` и новые посты, старых `/blog/{slug}` нет, страницы трасс на месте
- [x] 5.9 Проверка уникальности слагов постов рубрики `trassy` против реестра трасс — `site/scripts/check-cms-integrity.ts`; совпадение слага поста и трассы даёт ошибку до публикации
- [x] 5.10 Тесты адресов, 301, рубрик и sitemap — `site/tests/blog.test.ts`, `site/tests/sitemap.test.ts`, `site/tests/routes.test.ts`; покрыты новый адрес, 301, рубрика `trassy`, пост без рубрики

## 6. Ссылки в контенте

- [x] 6.1 Добавить в проверку целостности правило «внутренний путь вне markdown-ссылки» с перечнем мест — `site/src/lib/integrity.ts`, `site/scripts/check-cms-integrity.ts:16-17`; `answer` вопросов, `body` страниц, `body` и блоки постов проверяются, ошибка даёт список и exit 1
- [x] 6.2 Покрыть правило тестом на выборке из реальных данных — `site/tests/integrity.test.ts`; голый `/moscow/services/tehpomosch` ловится, `[ссылка](/route)` — нет
- [x] 6.3 Добавить страховку рендера: правило markdown-it, оборачивающее голые внутренние пути из реестра маршрутов в `<a>`, включаемое флагом — `site/src/lib/markdown.ts:7`; тест в `site/tests/markdown.test.ts` подтверждает `<a href>` и отсутствие ложных срабатываний в коде и URL с протоколом
- [x] 6.4 Проверить стили ссылок в тексте и в блоках поста — `site/src/components/pages/Prose.astro:48-53`, `site/src/styles/global.css:116-120`; ссылка визуально отличается от текста, посещённые состояния не ломают вёрстку

## 7. Данные CMS (инструменты CMS, не код)

- [x] 7.1 Подобрать и поставить обложки шести опубликованным постам 111–116: `images_search` (license=free_commercial, type=photo, orientation=wide) → `media_import` → `posts_update` с `title` и `cover_media_id` — CMS поста 111–116; у всех шести постов `cover` непустой, листинг и `og:image` показывают картинку
- [x] 7.2 Переписать голые пути в markdown-ссылки с анкорами в вопросах — CMS `faq` (в том числе id 361 «Сколько ждать техпомощь?», где сейчас «Услуги — /moscow/services/tehpomosch…»), через `entries_show`/`entries_update` полным набором `values`; каждый адрес проверен HTTP 200
- [x] 7.3 Переписать голые пути в страницах и постах — CMS `pages_update` (`body`), `posts_update` (`body` и `blocks`, блоки заменяются целиком); в текстах нет путей без ссылки, `check:cms` показывает ноль замечаний
- [x] 7.4 Сверить `seo.canonical` и `url` в `json_ld` постов 111–116 с новым рубричным адресом — CMS `seo_show`/`seo_update`, `posts_show`/`posts_update`; предупреждений `[seo]` в логах сборки нет, `Article.url` указывает на живой адрес
- [x] 7.5 Пересобрать sitemap после правок — CMS `sitemap_rebuild`; карта содержит рубрики и новые адреса постов, старых адресов нет
- [x] 7.6 Владелец: подтвердить выбранные обложки и тексты ссылок — CMS; картинки не товарные и не чужие платные, анкоры осмысленные (подтверждено владельцем 2026-12-09: обложка 114 = media 188 pxhere CC0, замены related-ссылок в 13 записях)

## 8. Тесты и приёмка

- [x] 8.1 `cd site && npm run check` — 0 ошибок `astro check` и TypeScript
- [x] 8.2 `cd site && npm run lint` — 0 ошибок ESLint
- [x] 8.3 `cd site && npm run test` — все файлы зелёные (до изменения 37 файлов / 312 тестов), новые тесты включены
- [x] 8.4 `cd site && npm run check:cms` — целостность связей, голые пути и коллизии слагов трасс: ноль замечаний
- [x] 8.5 `cd site && npm run build` — сборка проходит, `prebuild` пересобирает реестр
- [x] 8.6 Ручная проверка меню: наведение на «Все разделы» и проход курсором вниз до пункта; Tab/Enter/Space/Escape; тап и повторный тап на таче — панель открывается, пункт выбирается, меню закрывается (на мобиле — MobileMenu). Проверено Playwright на preview: hover и ход мыши к правому нижнему пункту без закрытия, закрытие через ~180 мс после ухода; Tab/Enter/Escape/Space; клик вне закрывает; на ≤1180 px мега-меню скрыто намеренно, MobileMenu открывается/закрывается тапом, горизонтального скролла нет
- [x] 8.7 Ручная проверка города: `curl -sI http://127.0.0.1:4390/tyumen | grep -i set-cookie` даёт `zr_city=tyumen`; после `/tyumen` на `/` в шапке «Тюмень»; `/no-such-city` — 404 без cookie; `/moscow/...` даёт Москву
- [ ] 8.8 Ручная проверка блога и контента: `/blog` содержит `<img>` обложек; `og:image` поста не `og-default`; `/blog/akb` — 200; `/blog/<slug>` — 301 на `/blog/<cat>/<slug>`; `/blog/trassy/{road}` — 200; `/voprosy/skolko-zhdat-tehpomosch` — пути внутри `<a>`; sitemap содержит рубрики и новые адреса постов, старых нет

## 9. Открытые вопросы владельцу

- [x] 9.1 Плоский `/blog/{slug}` вместо рубричного адреса — решение владельца; при выборе плоского 301 и правка `seo.canonical`/`json_ld` отменяются, остаются только рубрики-страницы — решение: рубричный адрес /blog/{rubric}/{slug} с 301
- [x] 9.2 Cookie `zr_city`: `HttpOnly=true` (рекомендация) или открытая для чтения клиентом — решение владельца — решение: HttpOnly
- [x] 9.3 Предлагать ли смену города на нейтральных страницах баннером («Вы из Тюмени?») — решение владельца; сейчас только шапка — решение: баннера нет, только шапка
