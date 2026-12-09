# Proposal

## Why

Главная `site/` собирается из CMS-секций, но рисует их почти без графики. Токены — плоский тёплый фон и оранжевый акцент: `--color-bg: #f6f4f3` (`site/src/styles/global.css:29`), `--color-accent: #f5b754` (`:38`), единственный шрифт Montserrat (`:46-47`), вместо линеек — три уровня теней (`:76-78`). Секции — белые плашки с обводкой (`site/src/components/home/WhyUsSection.astro:45`, `site/src/components/layout/Footer.astro:78`), градиентов, паттернов и декоративного слоя нет ни в одном из 15 компонентов `site/src/components/home/`.

Иконки не образуют ряда: 25 inline-путей 24×24 в `site/src/components/ui/Icon.astro:6-31`, `:42`, и отдельно 18 иконок и 5 иллюстраций/фонов в `site/public/media` (реестр — `site/src/lib/media/assets.ts:19-57`: иконки 24×24, иллюстрации 1024×1024). Наборы из разных библиотек, толщина штриха разная, у файлов цвет зашит — единого визуального языка нет.

Состав и порядок главной задаёт CMS: `homeSectionPlan` (`site/src/lib/home.ts:201`) сортирует `home-sections` по `sort`, `site/src/components/home/SectionRenderer.astro:30-44` раскладывает 15 известных `kind`, перечень — `site/src/lib/cms/collections.ts:166-182` и CMS-поле (`docs/seo/content-plan.md:212-228`). Значит новый блок — это ветка рендера, значение в select и запись в CMS; иначе он не появится (`site/src/pages/index.astro:24`, `:38-39`).

Карты на главной нет, хотя координаты у городов есть: `City.latitude`/`longitude` (`site/src/lib/cms/types.ts:96-97`), статический реестр Крыма (`site/src/lib/cities-static.ts:18`), центры пилота (`site/src/lib/api/city-centers.ts:7-12`). Города показаны списком из 12 ссылок (`site/src/components/home/CitiesSection.astro:19`, `:26-27`). Карта реализована только в админке: `frontend/src/widgets/requests-map` на react-leaflet (`frontend/package.json:26`, `:30`), в `site/package.json` зависимостей Leaflet нет — публичному сайту карту надо собрать заново.

Референс требует другой пластики: холст-«лист» на подложке, двухтонные заголовки, моно-подписи, линейки-штрихкоды, таблетки со стрелкой, гигантские слова, градиентные и паттерные фоны. Это не косметика одного блока — меняются токены и общие примитивы, поэтому изменение идёт тремя capability.

## What Changes

- Дизайн-система: палитра, шрифты Inter Tight/Onest и JetBrains Mono/IBM Plex Mono, радиусы и графические токены в `site/src/styles/global.css`; акцент `#004dc0` вместо `#f5b754`.
- Слой графики: `ui/RulerDivider.astro`, градиентные и паттерные фоны (непрозрачность ≤ 0.08 и ≤ 0.06), маски фото, плавающие карточки, гигантское слово-лента, водяной знак в футере.
- Иконки и иллюстрации: inline-иконки единой толщины в `ui/Icon.astro` для интерфейса, ассеты media MCP — в `site/public/media/`, реестр `lib/media/assets.ts`, вывод через `ui/MediaImage.astro`.
- Рестайл секций главной: шапка и hero, помощь на дороге, услуги, почему мы и цифры, отзывы, как это работает, лента с заявкой, футер; FAQ, блог, партнёры, кейсы, безопасность и города — те же приёмы.
- Новая секция карты `kind: map`: React-остров `client:visible`, статичный плейсхолдер без CLS, fallback без JS, запись в CMS `home-sections` после услуг, фикстура и тест порядка.
- Документация: новый `docs/design.md`, `docs/architecture.md` §4, `docs/seo/content-plan.md` §2.10.

## Capabilities

### New Capabilities

- `site-design-system`: токены, палитра, типографика, графические приёмы, иконки и иллюстрации, доступность и бюджет производительности.
- `home-sections`: соответствие секций референса секциям ZaRulem, рестайл каждой секции, порядок и состав из CMS.
- `home-map`: новая секция карты на главной, данные городов, плейсхолдер без CLS, остров и fallback без JS.

### Modified Capabilities

- Нет. Спецификации v2 из #41 в `openspec/specs/` ещё не применены, поэтому требования идут новыми capability, а не в `MODIFIED Requirements`.

## Impact

- `site/src/styles/global.css`, `site/public/fonts/`, `site/public/media/`, `site/src/lib/media/assets.ts`.
- `site/src/components/ui/{Icon,RulerDivider,MediaImage,Button}.astro`, новые примитивы декора; `site/src/components/layout/{Header,Footer}.astro`.
- Все 15 компонентов `site/src/components/home/`, `SectionRenderer.astro`, `site/src/lib/home.ts`, `site/src/lib/cms/collections.ts`; новый `site/src/components/home/MapSection.astro` и остров карты.
- `site/package.json` — `leaflet`, `react-leaflet`, `@types/leaflet` (как в `frontend/`).
- `site/tests/fixtures/cms.ts`, `site/tests/home-sections.test.ts`; данные CMS `home-sections` (новая запись `kind=map`).
- Документация: `docs/design.md` (новый), `docs/architecture.md` §4, `docs/seo/content-plan.md` §2.10.
- Проверки: `npm run check`, `npm run lint`, `npm test`, `npm run build` в `site/` (CI — `.gitlab-ci.yml:58-85`), скриншоты 1440/390, Lighthouse mobile.
