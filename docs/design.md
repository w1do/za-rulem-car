# Дизайн-система сайта ZaRulem

## Палитра и токены

Все значения палитры, радиусов и графического слоя объявлены один раз в `:root` в `site/src/styles/global.css:49-150`. Палитра холодная: тёплых (жёлтых и оранжевых) оттенков в ней нет, единственный акцент — синий `#004dc0`.

Холст: у `html` подложка `--color-bg` `#d5d5d5` (`site/src/styles/global.css:158-163`), у `body` белый «лист» `--color-surface` `#ffffff`, не шире `--container-max` 1440px и по центру (`margin: 0 auto`, `site/src/styles/global.css:165-179`). Подложка видна только по краям листа на широких экранах; секции без своего фона остаются на белом.

### Поверхности и текст

| Токен | Значение | Роль |
| --- | --- | --- |
| `--color-bg` | `#d5d5d5` | Подложка холста вокруг «листа» |
| `--color-surface` | `#ffffff` | «Лист» контента, белые карточки и панели |
| `--color-surface-muted` | `#e9eef2` | Чередующиеся секции и приглушённые панели |
| `--color-header` | `#e2e7eb` | Фон шапки |
| `--color-text` | `#191919` | Основной текст |
| `--color-text-soft` | `#3c3d3d` | Мелкий моно и приглушённый текст на `#e9eef2` и `#e2e7eb`; тёмная кнопка |
| `--color-muted` | `#6d7072` | Моно и приглушённый текст на белом |
| `--color-heading-dim` | `#9aa0a6` | Только декор: 2.64:1 на белом, текстом не используется |
| `--color-border` | `#e0e0e0` | Обводки 1px и штрих линейки (`--ruler-color` того же значения) |
| `--color-border-strong` | `#c9cdd1` | Сильные обводки кнопок и полей, таблетка меню (`--color-tab`) |

### Бренд

| Токен | Значение | Роль |
| --- | --- | --- |
| `--color-accent` | `#004dc0` | Единственный акцент: CTA, ссылки, фон футера |
| `--color-accent-strong` | `#0752c1` | Линии футера (`--color-footer-line` того же значения) |
| `--color-accent-dark` | `#1a5fc6` | Hover ссылок, водяной знак футера, обводка `:focus-visible` |
| `--color-accent-soft` | `#dde8f9` | Подложка акцентных плашек и тегов |
| `--color-accent-line` | `rgb(0 77 192 / 40%)` | Линии и разделители акцентом |
| `--color-accent-shadow` | `rgb(0 77 192 / 32%)` | Тень акцентной кнопки (`site/src/components/ui/Button.astro`) |
| `--color-accent-focus` | `rgb(0 77 192 / 24%)` | Кольцо фокуса полей (`site/src/components/pages/ContactForm.css`) |
| `--color-on-accent` | `#ffffff` | Текст и иконки на акценте |

### Тёмные секции и служебные заливки

| Токен | Значение | Роль |
| --- | --- | --- |
| `--color-dark` | `#191919` | Фон тёмной секции «Почему мы» |
| `--color-dark-button` | `#3c3d3d` | Тёмная кнопка и таблетка CTA в шапке |
| `--color-tab` | `#c9cdd1` | Таблетка меню (тот же цвет, что `--color-border-strong`) |
| `--color-icon-bg` | `#f0f0f0` | Кружок под иконкой |
| `--color-bar-empty` | `#d9d9d9` | Пустые столбики графика цифр |

### Футер

| Токен | Значение | Роль |
| --- | --- | --- |
| `--color-footer-bg` | `#004dc0` | Фон футера во всю ширину |
| `--color-footer-line` | `#0752c1` | Линии сетки футера — декор |
| `--color-footer-mark` | `#1a5fc6` | Водяной знак-«прицел» — декор |
| `--color-footer-text` | `#b2caec` | Приглушённый текст только на крупном кегле |

### Ошибки и успех

| Токен | Значение | Роль |
| --- | --- | --- |
| `--color-danger` | `#b91c1c` | Текст ошибки формы на белом |
| `--color-danger-strong` | `#9b1c1c` | Текст ошибки на `--color-danger-soft` |
| `--color-danger-soft` | `#fdecec` | Подложка сообщения об ошибке |
| `--color-success` | `#1f7a45` | Подтверждение отправки, успешный статус |

### Радиусы

| Токен | Значение | Роль |
| --- | --- | --- |
| `--radius-sm` | `10px` | Поля, метки, мелкие элементы |
| `--radius-md` | `14px` | Карточки среднего размера, плавающие плашки |
| `--radius-lg` | `24px` | Крупные карточки и панели секций |
| `--radius-xl` | `32px` | Крупные контейнеры |
| `--radius-photo` | `32px` | Маска фото; отдельным токеном, чтобы фото не зависело от радиуса карточек |
| `--radius-pill` | `999px` | Таблетки, круги со стрелкой, счётчики |

### Графический слой

| Токен | Значение | Роль |
| --- | --- | --- |
| `--ruler-height` | `12px` | Высота штриха линейки-«штрихкода» |
| `--ruler-gap` | `12px` | Шаг штриха |
| `--ruler-color` | `#e0e0e0` | Штрих на светлом фоне |
| `--ruler-color-inverse` | `rgb(255 255 255 / 20%)` | Штрих на `#191919` и в футере |
| `--pattern-opacity-grid` | `0.08` | Непрозрачность сеток и точек сверх потолка не поднимается |
| `--pattern-opacity-scatter` | `0.06` | Непрозрачность россыпи иконок на фоне |

### Правило цвета

В компонентах допустимы только `var(--color-*)` из `site/src/styles/global.css`; hex-, `rgb()`- и hsl-литералы в `site/src/components/` и `site/src/pages/` запрещены. Две записи, похожие на литерал, литералом не являются: второй аргумент `var(--color-surface-muted, #e9eef2)` в `site/src/components/home/HomeMap.css` — фолбэк для острова Leaflet, `#000` в `mask-image` — непрозрачность маски, а не цвет. Новый оттенок заводится токеном в `:root`, а не в компоненте.

`--radius-xl`, `--radius-photo`, `--ruler-*` и `--pattern-opacity-scatter` объявлены, но компонентами пока не используются: `ui/RulerDivider` и маска фото ещё не сделаны (пункты 2.1 и 2.2 в `openspec/changes/redizain-glavnoi-po-referensu-grafika-ikonki-karta-48/tasks.md`); `--pattern-opacity-grid` уже применён в `HeroSection.astro` и `MapSection.astro`.

## Типографика

Две гарнитуры: Inter Tight для заголовков и текста (`--font-sans`: `'Inter Tight', 'Onest', 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif`), JetBrains Mono для микроподписей (`--font-mono`: `'JetBrains Mono', 'IBM Plex Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace`). Фолбэки — Onest и IBM Plex Mono соответственно, остальные звенья системные.

### Самохостинг и загрузка

Оба шрифта лежат локально в `site/public/fonts`: `inter-tight-cyrillic.woff2`, `inter-tight-latin.woff2`, `jetbrains-mono-cyrillic.woff2`, `jetbrains-mono-latin.woff2`. В `site/src/styles/global.css:9-47` четыре `@font-face`: `font-style: normal`, диапазон веса `100 900` у Inter Tight и `100 800` у JetBrains Mono, `font-display: swap`, разбиение по `unicode-range` — кириллица `U+301, U+400-45F, U+490-491, U+4B0-4B1, U+2116`, латиница с пунктуацией и валютами `U+0-FF, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+304, U+308, U+329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD`.

Preload ровно один — `site/src/components/layout/BaseLayout.astro:66-73` объявляет `<link rel="preload" href="/fonts/inter-tight-cyrillic.woff2" as="font" type="font/woff2" crossorigin>`: кириллица важнее латиницы для LCP-текста первого экрана. Остальные три файла браузер забирает по `unicode-range` при первом совпадении символов.

### Шкала

| Токен | Значение | Где применяется |
| --- | --- | --- |
| `--font-size-hero` | `clamp(44px, 7vw, 110px)` | Заголовок первого экрана |
| `--font-size-h1` | `clamp(32px, 4.2vw, 64px)` | `h1` |
| `--font-size-h2` | `clamp(28px, 3.2vw, 48px)` | `h2` — заголовки секций |
| `--font-size-h3` | `clamp(20px, 1.6vw, 24px)` | `h3` и заголовки карточек |
| `--font-size-lead` | `clamp(16px, 1.1vw, 20px)` | Вводный абзац |
| `--font-size-mono` | `12px` | `.mono-label` |
| `--font-size-mono-sm` | `11px` | `.mono-label--sm` |

Базовый текст: `body` — 16px, `line-height: var(--line-height-body)` 1.6, сглаживание `antialiased` (`site/src/styles/global.css:165-179`); `strong` — вес 600.

### Заголовки

`h1`–`h4` получают вес 500 (не 700), `line-height: var(--line-height-heading)` 0.98, `letter-spacing: var(--letter-spacing-heading)` −0.03em, `text-wrap: balance`, `overflow-wrap: break-word` (`site/src/styles/global.css:205-215`). `h1`, `h2` и `h3` берут размер из своей переменной шкалы.

`h3` и `h4` переопределяют интерлиньяж на `--line-height-title` 1.1 (`site/src/styles/global.css:229-233`): карточные заголовки переносятся на две строки, и при 0.98 строки слипаются. Поэтому 0.98 — только для `h1`/`h2` первого экрана и секций, 1.1 — для карточных заголовков.

### Моно и микроподпись

`.mono-label` (`site/src/styles/global.css:287-301`) — `inline-flex` с `gap: var(--space-2)`, `font-family: var(--font-mono)`, 12px, вес 500, `line-height: 1.2`, `letter-spacing: var(--letter-spacing-mono)` +0.04em, `text-transform: uppercase`. Модификатор `.mono-label--sm` опускает кегль до 11px. Токенов кегля два — 11 и 12px; отдельного токена 13px нет, в `site/src/components/ui/Badge.astro:20` кегль 13px задан литералом.

## Контраст (WCAG 2.1 AA)

Отношения посчитаны по формулам WCAG 2.1 (relative luminance, `(L1+0.05)/(L2+0.05)`). Пары ниже — фактическое покрытие палитры; каждая пара с решением.

| Пара | Отношение | Решение |
|---|---|---|
| #191919 на #ffffff | 17.58:1 | AA, основной текст |
| #191919 на #e9eef2 | 15.05:1 | AA |
| #191919 на #e2e7eb | 14.12:1 | AA, шапка |
| #191919 на #d5d5d5 | 11.98:1 | AA, подложка |
| #6d7072 на #ffffff | 4.99:1 | AA, моно и приглушённый текст на белом |
| #6d7072 на #e9eef2 | 4.27:1 | не AA для мелкого → #3c3d3d (9.33:1) |
| #6d7072 на #e2e7eb | 4.00:1 | не AA для мелкого → #3c3d3d (8.75:1) |
| #6d7072 на #d5d5d5 | 3.40:1 | не AA → текст на подложке не размещаем |
| #9aa0a6 на #ffffff | 2.64:1 | только декор (--color-heading-dim), не текст |
| #ffffff на #004dc0 | 7.44:1 | AA, текст на акценте |
| #ffffff на #0752c1 / #1a5fc6 | 7.03 / 6.01:1 | AA |
| #004dc0 / #1a5fc6 на #ffffff | 7.44 / 6.01:1 | ссылки и фокус, AA |
| #b2caec на #004dc0 | 4.45:1 | только крупный текст футера (≥24px или ≥18.66px bold) |
| #b2caec на #0752c1 | 4.20:1 | только крупный текст или декор |
| #0752c1 и #1a5fc6 на #004dc0 | 1.06 / 1.24:1 | линии и водяной знак футера — декор |
| #ffffff на #191919 | 17.58:1 | тёмная секция |
| #ffffff на #3c3d3d | 10.90:1 | тёмная кнопка |
| #004dc0 на #dde8f9 | 6.02:1 | текст на accent-soft |
| #b91c1c на #ffffff; #9b1c1c на #fdecec | 6.47 / 7.14:1 | ошибки форм |

### Правила применения

- Мелкий моно на `#e9eef2` и `#e2e7eb` — только `#3c3d3d` (`--color-text-soft`); на белом — `#6d7072` (`--color-muted`).
- Мелкий текст футера — `#ffffff`; `#b2caec` (`--color-footer-text`) только на крупном кегле.
- Первая строка двухтонного заголовка — `#6d7072`, не `#9aa0a6`: у `--color-heading-dim` 2.64:1, он остаётся декором.

Токены `--color-success` `#1f7a45`, `--color-tab` `#c9cdd1`, `--color-icon-bg` `#f0f0f0` и `--color-bar-empty` `#d9d9d9` в замеренную таблицу не входят: отношения для них не считались и не заявляются.

## Ассеты и лицензии

Все SVG скачаны со склада ассетов по `object_key` (вебхук `https://n8n.w1do.ru/webhook/assets-file?object_key=…`), прогнаны через `svgo --multipass` с сохранённым `viewBox` и лежат в `site/public/media`. Хотлинк вебхука не используется. Реестр `site/src/lib/media/assets.ts` хранит путь, ширину, высоту из `viewBox` и русский alt; декоративные слои заведены с пустым alt и в дерево доступности не попадают. Тест `site/tests/media-assets.test.ts` сверяет реестр с файлами: существование, размеры по `viewBox`, alt у содержательных картинок и отсутствие внешних адресов.

### Лицензии наборов

Метаданные склада (`assets_search`) отдают набор (`set`), стиль и подпись, но поля лицензии в них нет; файлы лицензий по путям наборов вебхук не отдаёт (запрос возвращает 500). Поэтому в таблице зафиксировано фактическое состояние — «не заявлена в метаданных склада» — вместо выдуманной лицензии: наборы лежат во внутреннем складе агентства. До передачи сайта заказчику владелец склада подтверждает право коммерческого использования по каждому набору; при запрете ассет заменяется своим SVG той же толщины 1.5 (решение 8 в `openspec/changes/redizain-glavnoi-po-referensu-grafika-ikonki-karta-48/design.md`).

Набор `letras` не взят: иконки duotone (фиолетовый контур `#321c6c` с персиковой заливкой `#ffcbbd`, толщина 0.5) не проходят по единой толщине 1.5 и `currentColor`. Вместо `letras/Target` нарисован свой `target`, вместо `letras/Tools` — свои `wrench` и `toolbox` в `ui/Icon.astro`.

| Файл | Набор | Лицензия | Где используется |
| --- | --- | --- | --- |
| `bg-blue-light-03.svg` | gradients-blue | не заявлена в метаданных склада | Фон hero (запасной) и футера |
| `bg-blue-light-08.svg` | gradients-blue | не заявлена в метаданных склада | Градиент чередующихся секций ниже первого экрана |
| `bg-sky-dark-02.svg` | gradients-sky | не заявлена в метаданных склада | Фон тёмной секции «Почему мы» |
| `bg-mesh-04.svg` | backgrounds-platform | не заявлена в метаданных склада | Лента с заявкой и блок подписки |
| `bg-grid-graph-axes.svg` | backgrounds-grids | не заявлена в метаданных склада | Сетка-«линейка» под заголовками, непрозрачность ≤ 0.08 |
| `bg-grid-dashed.svg` | backgrounds-grids | не заявлена в метаданных склада | Плейсхолдер карты городов, непрозрачность ≤ 0.08 |
| `bg-tools-scatter.svg` | backgrounds-icon-sheets | не заявлена в метаданных склада | Россыпь инструментов на фоне, непрозрачность ≤ 0.06 |
| `bg-polka-dots.svg` | backgrounds-hero-patterns | не заявлена в метаданных склада | Точки hero и CTA, непрозрачность ≤ 0.08 |
| `decor-orb-booking.svg` | decor-cta-icons | не заявлена в метаданных склада | Декор карточки «Оставить заявку» |
| `decor-orb-search.svg` | decor-cta-icons | не заявлена в метаданных склада | Декор карточки поиска услуги |
| `decor-tile-calendar.svg` | decor-cta-icons | не заявлена в метаданных склада | Декор блока подписки |
| `ill-phone-navigation.svg` | technology | не заявлена в метаданных склада | Навигация и GPS-маршрут: пустые состояния, FAQ |
| `ill-user-location.svg` | digital-business | не заявлена в метаданных склада | Геолокация пользователя в секции городов |
| `ill-globe-map.svg` | social-media | не заявлена в метаданных склада | Карта мира с метками в списке городов и на 404 |
| `ill-electric-car.svg` | technology | не заявлена в метаданных склада | Электромобиль в услугах и статьях |
| `icon-car-sedan.svg` | smoothproject-medium | не заявлена в метаданных склада | Выбор типа авто, карточки услуг |
| `icon-car-suv.svg` | smoothproject-medium | не заявлена в метаданных склада | Выбор типа авто, карточки услуг |
| `icon-car-electric.svg` | smoothproject-medium | не заявлена в метаданных склада | Электромобили в каталоге услуг |
| `icon-tow-truck.svg` | termicons-line | не заявлена в метаданных склада | Эвакуатор и доставка |
| `icon-map-pin-v2.svg` | smoothproject-medium | не заявлена в метаданных склада | Метка города на карте |
| `icon-placemarker.svg` | smoothproject-light | не заявлена в метаданных склада | Метка точки на карте и в списках |
| `icon-battery-empty.svg` | termicons-line | не заявлена в метаданных склада | Разряженный аккумулятор в услугах |
| `icon-snowflake.svg` | smoothproject-medium | не заявлена в метаданных склада | Отогрев автомобиля |
| `icon-shield-check.svg` | smoothproject-light | не заявлена в метаданных склада | Гарантия и безопасность |
| `icon-arrow-up-right.svg` | universal-line | не заявлена в метаданных склада | Кнопки и ссылки перехода |
| `icon-play.svg` | termicons-line | не заявлена в метаданных склада | Видеоотзыв, мини-карточка отзывов |
| `icon-road-solid.svg` | termicons-solid | не заявлена в метаданных склада | Трасса и дорожные разделы |
| `icon-clock.svg` | termicons-line | не заявлена в метаданных склада | Время работы и ожидания |
| `icon-user-check.svg` | smoothproject-medium | не заявлена в метаданных склада | Проверенный водитель и исполнитель |

### Свои SVG

Пробелы библиотеки закрыты иконками той же толщины 1.5 и `currentColor` — они лежат inline в `site/src/components/ui/Icon.astro`, файлов не требуют. Лицензия — своя работа в проекте ZaRulem.

| Иконка в `Icon.astro` | Что закрывает | Где используется |
| --- | --- | --- |
| `target` | знак-«прицел»: лого-марка и водяной знак | Шапка, футер |
| `canister` | канистра и топливо | Карточки доставки топлива |
| `tow-truck` | эвакуатор | Услуги и заявки на эвакуацию |
| `key`, `lock` | ключ и замок автомобиля | Вскрытие авто, доверие |
| `defrost` | отогрев автомобиля | Зимние услуги |
| `battery-empty` | АКБ 0% | Прикуривание и замена аккумулятора |
| `arrow-up-right` | стрелка ↗ | Кнопки и ссылки перехода |
| `play` | видео | Отзывы и медиа |
| `map` | карта | Карта городов и разделы |

### Бюджет

Декоративные SVG уложены в 30 КБ после svgo: самый тяжёлый — `bg-tools-scatter.svg` 28.7 КБ (45 групп, россыпь из 161 контура); чтобы попасть в бюджет, у него уменьшена точность координат пути до целых, у остальных она стандартная. Иллюстрации крупнее и в бюджет декора не входят: `ill-globe-map.svg` 61.1 КБ, `ill-phone-navigation.svg` 12.2 КБ, `ill-electric-car.svg` 12.0 КБ; они выводятся через `ui/MediaImage.astro` с `loading="lazy"` и размерами из реестра, поэтому в критический путь не попадают.
