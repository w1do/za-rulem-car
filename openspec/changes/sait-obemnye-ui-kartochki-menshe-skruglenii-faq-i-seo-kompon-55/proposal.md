# Proposal

## Why

Сайт `site/` структурно и по SEO готов, но визуально карточки и секции выглядят просто: крупные скругления, серые плашки без иерархии, нет иконок в плашках, бордеров и hover-эффектов. Токены задают плоский вид (`site/src/styles/global.css:29`, `:38`, `:76-78`), секции — белые плашки с обводкой (`site/src/components/home/WhyUsSection.astro:45`, `site/src/components/layout/Footer.astro:78`). Иконки разрознены: 25 inline-путей в `Icon.astro:6-31` и отдельно 18 иконок и 5 иллюстраций в `site/public/media` (реестр `site/src/lib/media/assets.ts:19-57`). FAQ-разметка живёт прямо в тексте страниц, а не раскрывающимся компонентом, поэтому её нельзя переиспользовать и наполнять из бэкенда. Нужен объёмный, информативный вид карточек и переиспользуемые компоненты FAQ и SEO-текста — без переделки структуры, маршрутов и SEO.

## What Changes

- Токены: скругления 8–10 px вместо крупных радиусов, многослойные тени, тонкие бордеры, переменные фоновых паттернов и градиентных полос секций (`global.css`).
- Базовый набор UI: Card, Icon в квадратной плашке, Badge, Button, SectionTitle — через них новый вид приходит во все секции.
- Полный проход по компонентам: 15 секций главной (`SectionRenderer.astro:30-44`), карточки городов и блога (`LinkGrid.astro`, `MapSection.astro`), шапка (`Header.astro`, `MegaMenu.astro`), футер (`Footer.astro`).
- Hover и focus-visible: подъём на 2–4 px, усиление тени, акцентный бордер.
- Новая CMS-коллекция `faq-items`: вопрос, ответ, короткий ответ для превью, категория, порядок сортировки, ссылка на источник, привязка к страницам и городам.
- Компонент `Faq.astro`: две колонки — слева SEO-текст с иллюстрацией, справа аккордеон вопросов по категориям; фильтр по слагу плюс категории с добором общих вопросов.
- Компонент `SeoText.astro`: типизированные блоки heading/paragraph/list/callout; работает от пропсов, от CMS и со слотом.
- Иконки и иллюстрации — только из склада через MCP media-assets; неподтверждённые места остаются без декора с пометкой в отчёте.
- Наполнение: первые 10–15 вопросов и SEO-блоки на 3–5 ключевых страницах.

## Capabilities

### New Capabilities
- `site-ui-components`: токены скруглений, теней и паттернов плюс переиспользуемые UI-компоненты (карточка, иконка в плашке, бейдж, кнопка, заголовок секции), применённые во всех секциях сайта.
- `faq-collection`: CMS-коллекция `faq-items` и переиспользуемый двухколоночный FAQ-компонент с аккордеоном по категориям.
- `seo-text-blocks`: независимый компонент SEO-текста на типизированных блоках (heading, paragraph, list, callout).

### Modified Capabilities
- Нет: структура страниц, маршруты, контракт секций главной (`kind`, `homeSectionPlan`), CMS-схема и SEO-разметка не меняются.

## Impact

- `site/src/styles/global.css` — токены радиусов, теней, бордеров, паттернов.
- `site/src/components/ui/*` — Card, Icon, Badge, Button, SectionTitle; новые `Faq.astro`, `SeoText.astro`.
- `site/src/components/home/*` (15 секций), `site/src/components/pages/LinkGrid.astro`, `PostBody.astro`, `site/src/components/layout/Header.astro`, `MegaMenu.astro`, `Footer.astro`.
- `site/src/lib/cms/collections.ts` — регистрация `faq-items`; `site/src/lib/cms/types.ts` — типы записей.
- `site/src/lib/media/assets.ts` — реестр ассетов из склада (MCP media-assets).
- Открытые хвосты, не закрываемые этой задачей: контакты (#49), подложка карты и лицензии ассетов (#50), город и мега-меню (#47).
- Проверки: `npm run check`, `npm run lint`, `npm run test`, `npm run build` плюс визуальный прогон headless.
