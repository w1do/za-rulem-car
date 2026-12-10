# Дизайн-система сайта ZaRulem

## Палитра и токены

Все значения палитры, радиусов, теней, бордеров, паттернов и графического слоя объявлены один раз в `:root` в `site/src/styles/global.css:49-253`. Палитра холодная: тёплых (жёлтых и оранжевых) оттенков в ней нет, единственный акцент — синий `#004dc0`.

Холст: у `html` и `body` фон `--color-surface` `#ffffff` (`site/src/styles/global.css:261-266`, `:268-281`); `body` занимает всю ширину окна, `max-width` у него нет, поэтому секции и карточки не зажаты в 1440px. Токен подложки `--color-bg` `#d5d5d5` в `html`/`body` не участвует: он остался подложкой отдельных блоков (`site/src/components/pages/FuelDeliveryCalculator.css:95`, `site/src/components/pages/ReviewList.astro:48`).

### Поверхности и текст

| Токен | Значение | Роль |
| --- | --- | --- |
| `--color-bg` | `#d5d5d5` | Серая подложка отдельных блоков (калькулятор, отзывы, сетка ссылок), не холст страницы |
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

### Второй акцент: мятный

Мятный — не второй бренд-акцент, а слой подложек, маркеров и подсветки. Кнопки, ссылки, CTA и активные состояния остаются синими `--color-accent`; мятным набирается только декор.

| Токен | Значение | Роль |
| --- | --- | --- |
| `--color-mint` | `#2fbd85` | Подложка пилюли, мятный маркер списка, заливка мокапа. Текстом не используется: 2.40:1 на белом |
| `--color-mint-dark` | `#14875d` | Мятный текст на белом (4.51:1, AA) и цифры нумерации |
| `--color-mint-soft` | `#e6faf1` | Светлая мятная подложка пилюль и чипов; с `--color-mint-dark` даёт 4.15:1 — только для крупного кегля (хвост 11.3 в change #54) |
| `--color-mint-line` | `#bfeeda` | Обводки, линия подсветки, штрихи мокапа |
| `--gradient-mint` | `linear-gradient(145deg, #e9fbf2 0%, #f7fefb 55%, #ffffff 100%)` | Подложка панели-мокапа и карточки цитаты |
| `--gradient-azure` | `linear-gradient(145deg, #e8f0ff 0%, #f4f8ff 60%, #ffffff 100%)` | Голубая панель-мокап карточки поста без обложки |
| `--gradient-glow-mint` | `radial-gradient(70% 80% at 75% 15%, rgb(47 189 133 / 0.22), transparent 70%)` | Блик поверх мятной панели |
| `--gradient-glow-azure` | `radial-gradient(70% 80% at 25% 12%, rgb(0 77 192 / 0.16), transparent 70%)` | Блик поверх голубой панели |

Токены объявлены в `site/src/styles/global.css:81-88`; в компонентах — только `var(--color-mint*)` и `var(--gradient-*)`, литералов нет.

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
| `--radius-sm` | `8px` | Бейдж, метка, квадрат «плюс/минус» вопроса, плашка стрелки ссылки |
| `--radius-md` | `10px` | Кнопка, поле формы, плашка иконки, картинка `ui/MediaImage.astro` по умолчанию |
| `--radius-lg` | `10px` | Верхний шаг шкалы; до него дотянуты карточки через `--card-radius` |
| `--radius-xl` | `10px` | Объявлен, ни один компонент его не берёт |
| `--radius-photo` | `10px` | Маска фото `ui/MediaMask.astro` (`rounded`, `top`), рамка карты, панель «фото» в CTA |
| `--radius-pill` | `999px` | Таблетки и чипы (город в шапке, «Все разделы», рубрика поста, кнопка формы обратной связи), круглые плашки-аватары, счётчики, номера нумерованных списков, столбики графика, маска `stadium` |
| `--card-radius` | `var(--radius-lg)` (10px) | Радиус тайла `size="md"` и всех оболочек на `--card-*`: вопрос FAQ, ссылка-карточка, врезка SEO-текста, иллюстрация FAQ |
| `--card-radius-feature` | `var(--radius-lg)` (10px) | Радиус крупного тайла `size="lg"`; от `md` отличается только размером и отступами |
| `--card-visual-radius` | `var(--radius-md)` (10px) | Радиус панели-мокапа внутри карточки |
| `--icon-plate-radius` | `var(--radius-md)` (10px) | Плашка иконки 40×40 |

Правило: 8–10 px — единственные радиусы карточек, секций, врезок, полей и мокапов. `--radius-pill` остаётся только у круглых и таблеточных форм и к карточкам не возвращается; локальный радиус больше 10 px в компоненте — расхождение, а не вариант дизайна.

### Тени и бордеры

Тень многослойная: три слоя вместо одного размытия — контактная тень 1 px даёт «прижатость» тайла к холсту, средний слой объём, дальний мягкий ореол. Бордер-волосок держит границу на белом.

| Токен | Значение | Роль |
| --- | --- | --- |
| `--card-border` | `color-mix(in srgb, var(--color-border) 55%, transparent)` | Обводка тайла в покое |
| `--card-border-hover` | `var(--color-accent)` | Акцентная обводка наведения и фокуса |
| `--card-shadow` | три слоя: `0 1px 1px / 0.04`, `0 4px 10px -4px / 0.08`, `0 16px 32px -18px / 0.14` | Тень покоя |
| `--card-shadow-hover` | три слоя: `0 1px 2px / 0.05`, `0 8px 18px -6px / 0.1`, `0 28px 56px -22px / 0.2` | Тень наведения: слои расходятся, смещение растёт |
| `--card-shadow-focus` | кольцо `0 0 0 3px var(--color-accent-focus)` плюс два слоя наведения | Фокус с клавиатуры: кольцо видно и без подъёма |
| `--card-lift` | `-3px` | Подъём карточки-ссылки |
| `--icon-plate-*` | `--icon-plate-size` 40px, `-radius`, `-bg`, `-border`, `-color`, `-bg-accent`, `-line-accent`, `-inverse-bg`, `-inverse-line` | Плашка иконки: светлая, акцентная, на тёмном фоне |
| `--border-hairline` | `1px solid var(--card-border)` | Волосяная линия стыка (сейчас — верхняя граница баннера поста) |
| `--border-shell` | `1px solid var(--color-border)` | Рамка блока; объявлена, потребителя пока нет |
| `--border-width` | `1px` | Толщина для составных границ; отдельно не используется |
| `--shadow-card`, `--shadow-lift`, `--shadow-pop` | прежние три уровня | Только слои над страницей: плавающие карточки, город в шапке, мега-меню, карточка цифр, калькулятор |

Правило: новая тень не заводится в компоненте. Карточка берёт `--card-shadow*`; всплывающий над страницей слой — один из трёх `--shadow-*`; литерал `box-shadow` в компоненте — расхождение (`site/src/styles/global.css:102-120`, `:216-220`, `:249-251`).

### Паттерны и полосы секций

| Токен | Значение | Роль |
| --- | --- | --- |
| `--pattern-grid` | две линейные градиентные полосы по `--color-border-strong` | Сетка 48 px в шапке секции |
| `--pattern-grid-size` | `48px 48px` | Шаг сетки |
| `--pattern-dots` | `radial-gradient(circle at 1px 1px, … 1px, transparent 0)` | Точки 22 px |
| `--pattern-dots-size` | `22px 22px` | Шаг точек |
| `--pattern-dots-inverse` | те же точки белым 28% | Паттерн футера |
| `--gradient-band` | `linear-gradient(180deg, --color-surface-muted, --color-surface)` | Мягкая полоса поверхности секции |
| `--gradient-band-accent` | `linear-gradient(90deg, transparent, --color-accent-line, transparent)` | Градиентная линия-акцент на стыке |
| `--band-line-height` | `1px` | Толщина линии-акцента |

Паттерн рисуется CSS-градиентами и файлов не грузит. Утилиты объявлены глобально в `site/src/styles/global.css:405-444`:

- `.section-pattern` — псевдослой `::before` за содержимым шапки: высота до 240 px, `mask-image` растворяет книзу, непрозрачность `--pattern-opacity-grid` 0.08; `.section-pattern--dots` переключает на точки с `--pattern-opacity-scatter` 0.06 (свои точки `DecorBackground` рисует на 0.08 — расхождение двух слоёв, а не правило). Вешается на `header` шапки, а не на всю секцию, чтобы длинные SEO-страницы не тяжелели.
- `.section-band` — фон `--gradient-band` плюс `--border-hairline` по верхней и нижней границе; `.section-band__line` — полоса-акцент на стыке (объявлена, потребителя пока нет).
- Потребители: `.section-band` — секция FAQ на главной (`site/src/components/home/FaqSection.astro:28`); паттерн приходит только через `SectionTitle` с `decor="grid|dots"`; футер рисует свой `::before` на `--pattern-dots-inverse` (`site/src/components/layout/Footer.astro:149-157`). Прямо ни одна секция production паттерн пока не включает — `decor="dots"` стоит только на витрине.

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

В компонентах допустимы только `var(--color-*)` из `site/src/styles/global.css`; hex-, `rgb()`- и hsl-литералы в `site/src/components/` и `site/src/pages/` запрещены. Записи, похожие на литерал, литералом не являются: второй аргумент `var(--color-surface-muted, #e9eef2)` в `site/src/components/home/HomeMap.css` — фолбэк для острова Leaflet; `#000` в `mask-image` — непрозрачность маски, а не цвет (`site/src/components/home/HomeMap.css`, `site/src/styles/global.css:424`, маска таблицы `site/src/components/pages/Prose.astro:346-347`). Новый оттенок заводится токеном в `:root`, а не в компоненте.

`--radius-xl`, `--border-shell`, `--border-width` и `.section-band__line` объявлены, но потребителя не имеют; карточки берут `--card-radius`/`--card-radius-feature`, мокап — `--card-visual-radius`, плашка иконки — `--icon-plate-radius`. Остальные графические токены в работе: `--ruler-*` — `ui/RulerDivider.astro`, `--radius-photo` — `ui/MediaMask.astro`, панель «фото» CTA и рамка карты, `--pattern-opacity-grid` — `DecorBackground.astro`, `MapSection.astro`, паттерн футера, `--pattern-opacity-scatter` — `DecorBackground.astro` и паттерн под иллюстрацией hero (`HeroSection.astro:195-205`).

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

Базовый текст: `body` — 16px, `line-height: var(--line-height-body)` 1.6, сглаживание `antialiased` (`site/src/styles/global.css:268-281`); `strong` — вес 600.

### Заголовки

`h1`–`h4` получают вес 500 (не 700), `line-height: var(--line-height-heading)` 0.98, `letter-spacing: var(--letter-spacing-heading)` −0.03em, `text-wrap: balance`, `overflow-wrap: break-word` (`site/src/styles/global.css:307-315`). `h1`, `h2` и `h3` берут размер из своей переменной шкалы.

`h3` и `h4` переопределяют интерлиньяж на `--line-height-title` 1.1 (`site/src/styles/global.css:331-335`): карточные заголовки переносятся на две строки, и при 0.98 строки слипаются. Поэтому 0.98 — только для `h1`/`h2` первого экрана и секций, 1.1 — для карточных заголовков.

### Двухтонный заголовок

Заголовок секции — один `h2` с двумя `span`: приглушённая часть идёт первой строкой цветом `--color-muted` `#6d7072`, тёмная — второй строкой `--color-text`. Оба `span` — `display: block`, между ними остаётся пробел, поэтому поисковик и скринридер читают заголовок цельным: текст не дублируется, не рвётся на два заголовка и не склеивается в одно слово. `--color-heading-dim` `#9aa0a6` для этого не годится (2.64:1) и остаётся декором.

Разбиение делает один хелпер — `splitSectionHeading(title, { maxLines, breakOnMark, balance })` (`site/src/lib/section-heading.ts`). Он работает с `title` записи CMS и ничего не дописывает: строки — это слова заголовка в исходном порядке, поэтому текст `h2` склеивается в исходный заголовок CMS с одиночными пробелами (проверено `site/tests/section-heading.test.ts`). `maxLines` — потолок строк (по умолчанию 2), `breakOnMark` считает двоеточие или тире готовой границей, `balance` задаёт способ деления по словам: `words` — поровну, `half` — ближе к половине строки, `width` (по умолчанию) — строки набираются до средней длины. Потребители: `ui/SectionTitle.astro` (через него — города, блог, вопросы, партнёры, кейсы, безопасность), `ServiceHeading.astro` (услуги и помощь на трассе), `HowItWorks.astro`, `ReviewsSection.astro`. Прежний `site/src/components/home/section-heading.ts` удалён, второго разбиения в проекте нет.

Карта собирает двухтонный заголовок вручную: начало из `title` записи, вторая строка — счётчик `citiesInLabel(count)` (`site/src/components/home/MapSection.astro:66-69`), чтобы цифра на странице считалась по данным, а не вводилась редактором.

### Моно и микроподпись

`.mono-label` (`site/src/styles/global.css:389-399`) — `inline-flex` с `gap: var(--space-2)`, `font-family: var(--font-mono)`, 12px, вес 500, `line-height: 1.2`, `letter-spacing: var(--letter-spacing-mono)` +0.04em, `text-transform: uppercase`. Модификатор `.mono-label--sm` опускает кегль до 11px. Токенов кегля два — 11 и 12px; отдельного токена 13px нет, в `site/src/components/ui/Badge.astro:20` кегль 13px задан литералом.

## Базовый набор UI

Пять компонентов в `site/src/components/ui` задают вид тайлов, шапок секций и действий; остальные примитивы (`RulerDivider`, `MonoLabel`, `MediaMask`, `DecorBackground`) — декор и подписи. Новый блок собирается из набора, а не из локальных стилей: своя пластика в компоненте — расхождение.

| Компонент | Когда применять | Контракт |
| --- | --- | --- |
| `Card.astro` | Любой тайл сетки: кейс, партнёр, хаб, CTA, пост, исполнитель, плавающая карточка карты | Пропсы `href`, `tone: surface\|tint\|dark`, `layout: visual-top\|text-top\|plain`, `size: md\|lg`, необязательные `title`/`icon`; слоты `visual`, default, `meta` |
| `Icon.astro` | Иконка интерфейса: услуги, шаги, ссылки, футер, плашки карточек | 41 имя, сетка 24×24, штрих 1.5, `currentColor`; `plate` — квадратная плашка 40×40, `plateTone: soft\|accent\|inverse`; `title` делает иконку содержательной (`role="img"`), без него — `aria-hidden` |
| `Badge.astro` | Короткий факт или статус в строке: скидка, «на связи», звёзды рейтинга, число отзывов, октановое число | `tone: neutral\|accent\|muted`; радиус `--radius-sm` 8px, бордер `--color-border`, кегль 13px |
| `Button.astro` | Действие: заявка, «все …», переход в раздел | `variant: primary\|secondary\|ghost\|arrow`, `size: md\|lg`, `href` или `<button>`; радиус `--radius-md` 10px, у `arrow` справа синий круг 44px на `--radius-pill`, сам круг декоративный |
| `SectionTitle.astro` | Шапка секции: надзаголовок, двухтонный `h2`, подзаголовок, декор, иллюстрация, кнопка «все …» | `title`, `eyebrow`, `subtitle`, `prefix` (сохраняет имена классов секции), `decor: ruler\|grid\|dots\|none`, `tone: surface\|inverse`, `illustration`; слоты `illustration`, `action` |

Правила набора:

- Плашка иконки — всегда 40×40 из `--icon-plate-*`; пропс `size` рядом с `plate` игнорируется, сторону задаёт `--icon-plate-size`, поэтому иконки в плашках не разъезжаются по секциям.
- Бейдж — подпись факта, а не действие: кликабельный переход делает `Button` или ссылка, бейдж на это не годится.
- `SectionTitle` сам делит заголовок через `splitSectionHeading` и красит части атрибутом `data-tone`, а не классом: секция передаёт только `prefix`, свои классы (`cities-block__title-lead`) остаются прежними. По умолчанию декор — линейка; паттерн (`grid`, `dots`) и слот `illustration` включает секция, когда фон не мешает тексту.
- Типографика внутри карточки — из `--font-size-h3` и `--line-height-title`, ссылки и кнопки — компонентами; ручных размеров шрифта в тайле нет.

### Витрина примитивов

Образцы всех компонентов — служебная страница `/dev/primitives` (`site/src/pages/dev/primitives.astro`): `RulerDivider`, `MonoLabel`, `Button`, `MediaMask`, `FloatingCard`, `GiantWord`, `DecorBackground`, `Card` во всех трёх тонах и трёх раскладках, `CardVisual`, `CardGrid`, `BlogCard`, `SectionTitle` с `decor="dots"` и иллюстрацией, `Icon` в трёх тонах плашки, `Badge` в трёх тонах, `Faq` с SEO-текстом и `SeoText` отдельно. Там же смотрят hover и фокус карточек, плашку 40×40, многослойную тень, раскрытый вопрос FAQ и пустое состояние.

Страница служебная: `noindex` в обоих режимах, в карту сайта не входит, а в production-сборке отвечает 404 и разметку примитивов не отдаёт (`site/src/pages/dev/primitives.astro:27-32`). Смотреть её — `npm run dev`; headless-инструмента для визуальной проверки в репозитории нет, поэтому витрина остаётся единственной точкой приёмки вида.

## Карточки и пластика

Все карточки сайта собираются из трёх примитивов. Оболочка — `site/src/components/ui/Card.astro`: пропсы `href`, `tone: surface|tint|dark`, `layout: visual-top|text-top|plain`, `size: md|lg` и необязательные `title`/`icon` для старых страниц (`site/src/components/ui/Card.astro:22-40`). Корень — `article`, при `href` — `a` с модификатором `card--link`, поэтому ячейка кликабельна целиком и отдельных растянутых ссылок не нужно. Слоты: `visual` (панель), default (тело), `meta` (подпись, прижата к низу, чтобы подписи соседних карточек стояли на одной линии); `layout="text-top"` меняет порядок через `order`.

| Токен | Значение | Роль |
| --- | --- | --- |
| `--card-radius` | `var(--radius-lg)` (10px) | Радиус тайла `size="md"` |
| `--card-radius-feature` | `var(--radius-lg)` (10px) | Радиус тайла `size="lg"`; радиус от размера больше не зависит |
| `--card-padding` | `var(--space-5)` | Внутренние отступы тайла |
| `--card-gap` | `var(--space-4)` | Зазор между блоками карточки и в bento-сетке |
| `--card-border` | `color-mix(in srgb, var(--color-border) 55%, transparent)` | Обводка-волосок в покое: на белом холсте тайл без рамки теряется |
| `--card-border-hover` | `var(--color-accent)` | Акцентная обводка наведения и фокуса |
| `--card-shadow` | три слоя от 1 px до 32 px | Тень покоя |
| `--card-shadow-hover` | три слоя, смещение и размытие растут | Тень наведения |
| `--card-shadow-focus` | кольцо `0 0 0 3px var(--color-accent-focus)` плюс слои наведения | Тень фокуса с клавиатуры |
| `--card-lift` | `-3px` | Подъём карточки-ссылки |
| `--card-mock-*` | `--card-mock-line`, `-line-strong`, `-surface`, `-surface-strong`, `-shadow` | Детали мокапа: линии, пилюли, плашки поверх градиента |

Токены объявлены в `site/src/styles/global.css:90-134`. Пластика: `border: 1px solid var(--card-border)`, радиус 10 px, `--card-shadow` (`site/src/components/ui/Card.astro:86-103`).

Правила карточки:

- **Наведение и фокус — одно состояние.** `Card` с `href` на `:hover` и `:focus-visible` поднимается на `--card-lift` 3 px, меняет тень на `--card-shadow-hover` и обводку на `--card-border-hover`; на `:focus-visible` к тени добавляется кольцо `--card-shadow-focus` (`site/src/components/ui/Card.astro:180-190`). Обводка на акцент — часть состояния: цвет не заменяется одной тенью.
- **Подъём отключается явно.** При `prefers-reduced-motion: reduce` `transform` снимается в `Card` и `blog-card` (`site/src/components/ui/Card.astro:196-201`, `site/src/components/pages/BlogCard.astro:162-166`); общее правило глушит только длительность переходов (`site/src/styles/global.css:480-496`), поэтому одного его мало.
- **Те же токены без `Card`.** Вопрос FAQ, ссылка-карточка `pages/LinkGrid.astro`, город на карте и карточка карусели услуг собирают ту же пластику сами: `--card-border`, `--card-radius`, `--card-shadow`; город на карте поднимается на 2 px — локальное значение вместо `--card-lift` (`site/src/components/home/MapSection.astro:420-441`).
- **Где подъём неуместен.** Статичные тайлы без `href` (услуги, шаги, ревью, карточка цифр) не поднимаются: движение означает кликабельность. Вопрос FAQ меняет только тень и обводку на `--color-accent-line`, и только при раскрытии, а не при наведении. Панель-мокап и декоративные слои не реагируют на курсор никогда.
- **Фокус у тайла без `href`.** `blog-card` кликабельна растянутой ссылкой заголовка, поэтому подъём у неё только на `:hover`, а клавиатурный фокус виден на самой ссылке (`site/src/components/pages/BlogCard.astro:155-160`). Ссылка-карточка `LinkGrid` показывает и то и другое (`site/src/components/pages/LinkGrid.astro:61-66`).

Тона меняют только фон и текст: `surface` — `--color-surface`/`--color-text`; `tint` — `--color-surface-muted`, вторичный текст `--color-text-soft` (у `--color-muted` на `#e9eef2` 4.27:1); `dark` — `--color-dark`, обводка `color-mix(--color-on-accent 16%)`, текст `--color-on-accent`, вторичный `--color-footer-text` (10.51:1) (`site/src/components/ui/Card.astro:109-117`).

### Панель-мокап

`site/src/components/ui/CardVisual.astro` — градиентная панель внутри карточки: варианты `rows` (строки списка), `stat` (крупная цифра), `chart` (столбики), `avatars` (кластер вокруг знака), `window` (тёмное окно с таблицей), `glyph` (знак-«прицел» с маршрутом); тона `mint`, `azure`, `dark` (`site/src/components/ui/CardVisual.astro:9-13`). Подложка — `--gradient-mint`/`--gradient-azure` плюс слой блика `--gradient-glow-*`, всё остальное — `--card-mock-*` и `--color-mint*`. Панель целиком `aria-hidden="true"`, `pointer-events: none`, без текста и `<img>`; высота от 168px (190 у `avatars`, `window`, `glyph`), радиус `--card-visual-radius` 10 px (`:143-195`).

### Bento-сетка

`site/src/components/ui/CardGrid.astro` — `repeat(auto-fit, minmax(min(100%, <min>px), 1fr))`, `min` по умолчанию 290, `gap` — `--card-gap` (`site/src/components/ui/CardGrid.astro:9-24`). Классы `.card-grid`, `.card-grid__wide`, `.card-grid__tall` объявлены глобально в `site/src/styles/global.css:446-478`, потому что их вешают и на ячейку `li`, и на сам тайл: `wide` — две колонки на ≥980px, `tall` — две строки с отменой на ≤767px.

### Где что лежит

- `Card`: кейсы (первый тайл `size="lg"`, `layout="text-top"`, панель `rows`), партнёры, хабы, CTA (`tone="tint"`, `size="lg"`), плавающая карточка карты, карточка поста, исполнитель (`visual-top`, `avatars`), карточки шагов на служебных страницах — `site/src/components/home/CasesSection.astro:45-83`, `PartnersSection.astro:51-63`, `FooterCtaSection.astro:93-102`, `CtaSection.astro:40-101`, `MapSection.astro:82-91`, `site/src/components/pages/BlogCard.astro:25-66`, `site/src/components/api/ExecutorCard.astro:17-38`.
- Ссылки-карточки: сетка ссылок `pages/LinkGrid.astro` (иконка в плашке, заголовок, пояснение, стрелка) — на ней стоят хабы городов, партнёров и рубрикатор «Вопросы и ответы».
- Токены без `Card`: сетка услуг — `ServicesCard.astro` на `--color-surface-muted` с акцентной рамкой и `--card-shadow-hover`; стопка партнёров в hero — `HeroPartnersCarousel.astro` на `--color-panel-*`; отзыв остаётся `figure` с `.review__card` (`site/src/components/home/ReviewsSection.astro:141`, `:284-310`); вопросы на страницах — `pages/FaqList.astro` на тех же `--card-*`, открытый вопрос меняет тень, обводка остаётся прежней (`site/src/components/pages/FaqList.astro:29-49`); FAQ с категориями и SEO-текстом — `ui/Faq.astro` (см. «FAQ: коллекция и компонент»).

## Главная: hero, услуги и CTA

Три секции заданы change #56 (`openspec/changes/redizain-hero-uslug-i-cta-po-referensam-56/`): первый экран с тёмной панелью и стопкой партнёров, статичная сетка услуг вместо двух лент, акцентная полоса финального призыва. Цвета, радиусы и тени — только токены `site/src/styles/global.css`; для тёмной панели объявлены отдельные `--color-panel-*`, `--radius-panel` 34 px, `--radius-panel-card` 22 px, `--shadow-panel`, `--gradient-panel` и точечный паттерн `--pattern-dots-panel` (12 px). У секций свои радиусы: полоса CTA — `--radius-band` 20 px, карточка услуги — `--radius-card-16` 16 px; на узких экранах точки hero берут маску `--mask-dots-panel-compact`.

### Hero: тёмная панель и стопка партнёров

`site/src/components/home/HeroSection.astro` — светлое поле `--color-bg`, внутри панель `.hero__panel` на `--gradient-panel` (от `#24282b` к `#121415`), радиус `--radius-panel`, тень `--shadow-panel`, текст `--color-panel-text`. Сетка панели — `0.9fr / 1fr` с `min-block-size` 420–560 px: текст слева, визуал справа.

- **Левая колонка.** Пилюля-надзаголовок «Помощь на дороге» — моно-капс на `--color-panel-surface` с обводкой `--color-panel-line`. `h1` делится на две строки по словам и не рвётся на предлоге (`splitTitle`, `STOP_WORDS`), первое слово набрано `--color-panel-accent` (`#9dbcff`, 8.1:1 на панели), размер `clamp(34px, 4vw, 60px)`. Лид — `--color-panel-muted`, до 46ch. Кнопка — «глянцевая» таблетка `--gradient-panel-cta` с белой стрелкой в круге `32 px`; фокусное кольцо на панели — `--color-panel-accent`, акцентное здесь не видно.
- **Правая колонка.** Фон — сетка точек `--pattern-dots-panel` с маской `--mask-dots-panel`, слой `aria-hidden` и `pointer-events: none`. Стопка — `site/src/components/home/HeroPartnersCarousel.astro`: `scroll-snap-type: x mandatory` по центру, карточки 250–320 px, поэтому соседние выглядывают из-за активной; неактивные притушены (`opacity: 0.42`), активная — плотная. Навигация — две круглые кнопки `40 px`, по одной слева и справа над стопкой: `chevron-down` из набора повёрнут на ±90°, `aria-label` «Предыдущий партнёр» / «Следующий партнёр», `aria-controls` на ленту. Скрипт ванильный: держит активную карточку по центру, обновляет подпись в нижней полосе и уважает `prefers-reduced-motion` (без плавной прокрутки).
- **Карточка партнёра.** Аватар 52 px: логотип `values.logo` или монограмма из первых букв двух слов названия (`--color-panel-accent`); имя, скидка `values.discount`, короткая цитата `values.description`, подпись «N городов» или «N услуг» (`hero-partners-data.ts`), ссылка `routes.partner(slug)` растянута на карточку. На первом экране не больше шести партнёров (`HERO_PARTNER_LIMIT`), остальные — в секции партнёров. Логотипов в CMS пока нет, поэтому монограмма — основная ветка, а не крайний случай.
- **Нижняя полоса.** Светлая `--color-surface` с косым вырезом `clip-path` слева примыкает к панели. Слева подпись активного партнёра (аватар, имя, «Партнёр программы», индикатор), справа — бегущая лента городов `content.cities` со ссылками `routes.city`; дубль списка `aria-hidden` и вне табуляции. Без партнёров полоса остаётся только с городами, без городов — только с партнёрами.

### Услуги: сетка вместо лент

`site/src/components/home/ServicesSection.astro` — светлая секция `Section muted`: пилюля «Услуги», двухтонный заголовок `ServiceHeading`, лид и декор шапки (глобус и искры из реестра медиа, `aria-hidden`). Прежних двух бегущих лент и острова `ServicesCarousels` больше нет.

- **Сетка.** `repeat(4, minmax(0, 1fr))` на десктопе, две колонки на ≤1024, одна на ≤640; зазор `--card-gap`.
- **Карточка** (`ServicesCard.astro`) — одна ссылка на услугу: плашка `--color-surface-muted`, радиус `--radius-lg`, рамка 2 px прозрачная (место под акцент), иконка 40 px в кружке слева сверху, круглая стрелка `arrow-right` справа сверху, пилюля-тег ветки, заголовок, описание до четырёх строк (`line-clamp`) и цена моно-текстом.
- **Состояние.** Наведение и `:focus-visible` дают одно: фон `--color-surface`, рамка `--color-accent`, тень `--card-shadow-hover`. Прозрачная рамка в покое держит геометрию — сетка не дёргается.
- **Порядок и число.** Порядок задаёт `items` записи `home-sections` (`readSlugList`), услуг вне списка нет; пустое поле — все услуги каталога. Сетка выводит до 16 карточек (`MAX_CARDS`), ниже — кнопка «Все услуги города». Ссылки прежние: `routes.serviceInCity` с фолбэком на хаб ветки `routes.cityServicesGroup`.

### CTA: акцентная полоса с роботом

`site/src/components/home/CtaSection.astro` — полоса `--color-accent` с радиусом `--radius-band` 20 px и отступами `clamp(28px, 3.4vw, 48px)`; фон дополняют диагональные градиенты на `color-mix` из `--color-accent-dark`/`--color-accent-strong` и слой «искр», всё декоративное и `aria-hidden`.

- Слева белая пилюля-надзаголовок, `h2` из CMS, абзац `color-mix(--color-on-accent 84%)` и кнопка-пилюля «Оставить заявку» со стрелкой. Справа робот `media.illustrations.robot` (`ill-robot.svg`, 240×240) с гало и искрами, размер `clamp(200px, 22vw, 340px)`.
- Кнопка ведёт на `BOT_URL` из `site/src/lib/env.ts`; для внешнего адреса — `target="_blank"` и `rel="noopener noreferrer"` со скрытой подписью о новой вкладке, при пустом или не-`http(s)` значении — на `/request` без `target`. Фокусное кольцо на синем — белое.
- Формы телефона, гигантского слова «ЗА РУЛЁМ» и скрипта `submitLead` в секции нет: заявка с телефона живёт на `/request` и `/contacts`.

## Страница поста

У `site/src/components/pages/Prose.astro` два режима через пропс `width`: `text` (по умолчанию) — 74ch для информационных страниц и страниц услуг, `post` — статья блога и страница трассы (`site/src/components/pages/Prose.astro`). В `post` одна колонка на весь пост: `--measure-post` 1180px, но не шире контейнера; шапка, тело, обложка и баннер берут один токен (`site/src/components/pages/BlogPostPage.astro`, `site/src/components/pages/PostBody.astro`). Рубрика, `h1`, лид, мета, тело и заголовки блоков начинаются от левой грани обложки, занимают ту же ширину и идут по левому краю; колонка центрируется. Иллюстрация, таблица, обложка и баннер идут по ширине колонки — отдельного вылета нет. На ≤768px колонка занимает ширину контейнера.

| Элемент | Размер | Источник |
| --- | --- | --- |
| Абзац статьи | 18px (`1.125rem`), интерлиньяж 1.75 | `--prose-font-size`, `--prose-line-height` (`site/src/styles/global.css:138-140`) |
| Первый абзац (лид) | `clamp(21px, 1.6vw, 22px)`, `--color-text` | `site/src/components/pages/Prose.astro:52-57` |
| `h2` статьи | `clamp(26px, 2.6vw, 34px)` | `:59-65` |
| `h3` статьи | `clamp(22px, 1.9vw, 24px)` | `:67-73` |
| Цитата | `clamp(20px, 2vw, 26px)`, вес 450 | `--prose-quote-size` (`site/src/styles/global.css:140`), карточка `:171-211` |
| Подпись `figcaption` | 13px моно, `--color-muted` | `:231-240` |

Цитата — карточка на `--gradient-mint` с радиусом `--card-radius`, декоративной кавычкой `«` и без левой обводки; последний абзац, начинающийся с тире, становится источником `.prose-quote__source` — моно 13px (`site/src/lib/markdown.ts:61-92`). Списки: `ul` — мятная точка `--color-mint` (вложенный уровень — `--color-mint-dark`), `ol` — `counter` с моно-цифрой в мятной пилюле (`site/src/components/pages/Prose.astro:89-160`). Подсветка `==текст==` — `<mark class="prose-mark">` с `--color-mint-soft` и линией `--color-mint-line`; `.prose-accent` на `span` — `--color-mint-dark` и вес 500 (`:243-258`). Инлайн-`code` — чип, `pre` — блок с прокруткой, `hr` — `--color-border`, `table` — карточка `.prose-table` с зеброй, `min-inline-size: 560px` и маской-подсказкой на мобиле (`:306-348`, `:346-347`).

Иллюстрация из markdown — `<figure class="prose-figure prose-bleed">` с `<figcaption>` из title, `loading="lazy"` и размерами-заглушкой `1200×800` (`site/src/lib/markdown.ts:11-12`, `:99-156`). Обложка поста грузится как LCP (`loading="eager"`, `fetchpriority="high"`), баннер — полосой `aspect-ratio: 16 / 5` с `max-block-size` 240px (160px на ≤768), `loading="lazy"` (`site/src/components/pages/PostBody.astro:25-51`, `:84-118`).

Шапка поста рисуется слотом `header` в `PageLayout` (`site/src/components/layout/PageLayout.astro:57-68`): пилюля рубрики, `h1` до 56px, лид и мета-строка «дата · время чтения · теги» (`site/src/components/pages/BlogPostPage.astro:62-89`). Время чтения считает `site/src/lib/reading-time.ts`: 180 слов в минуту, `Math.ceil`, минимум 1, из счёта вычитаются код, адреса ссылок и теги; в карточке поста — из `BlogCardItem.readingMinutes`, который считается по `body` и блокам (`site/src/lib/blog.ts:140-169`).

## FAQ: коллекция и компонент

### Запись в CMS

Коллекция `faq-items` зарегистрирована в `site/src/lib/cms/collections.ts:221` (`COLLECTIONS.faqItems`), тип записи — `FaqItemValues` (`site/src/lib/cms/types.ts:131-146`):

| Поле | Смысл |
| --- | --- |
| `question`, `answer` | Обязательные. Без любого из них запись не выводится: `readFaqItem` пропускает её с предупреждением в лог сборки |
| `short_answer` | Короткий ответ: отдельным абзацем над полным, чтобы превью читалось без раскрытия |
| `category` | Группа аккордеона; пусто — «Общие вопросы» в конце |
| `sort` | Порядок внутри группы; без него вопрос уходит в конец |
| `source_url` | Внешняя ссылка «Источник» под ответом |
| `pages`, `cities` | Слаги через запятую; пустой список значит «общая запись» |
| `is_published` | `false` — запись не попадает на сайт |

Правило: `pages` и `cities` — списки slug-ов, а не названия; регистр приводится к нижнему (`splitSlugList`). Запись с привязкой к странице на других страницах не показывается, общая — показывается везде. Отсутствующая в CMS коллекция не роняет страницу: `loadFaqItems` отдаёт пустой набор и одно предупреждение на процесс (`site/src/lib/cms/content.ts:126-142`).

### Отбор

`site/src/lib/faq-items.ts` — единственное место отбора. `selectFaqItems(entries, { slug, city, category })` фильтрует по `is_published`, затем по `matches`: запись с непустым `pages` обязана содержать слаг страницы, с непустым `cities` — город; `category` отбрасывает записи с чужой категорией, но общие без категории остаются. `groupFaqItems` раскладывает по категориям: порядок групп — редакционный список `CATEGORY_ORDER` (доставка топлива, техпомощь, цены, очереди), незнакомые категории идут после него, «Общие вопросы» — в конце; `sort` задаёт место вопроса внутри категории, а не порядок категорий, при равенстве — по тексту вопроса. `faqGroupsFor(entries, selection, fallback)` отдаёт запасной набор страницы, только если в коллекции нет ни одного совпадения; запасной набор может быть неполным — известны только вопрос и ответ, остальные поля подставляются пустыми.

### Компонент

`site/src/components/ui/Faq.astro` — две колонки `minmax(0, 1.05fr) / minmax(0, 1fr)`, на ≤980px одна. Слева `faq__intro`: иллюстрация из реестра, заголовок (`eyebrow`, `title`, `subtitle`), `SeoText` из `blocks` и слот `left`; без левой колонки аккордеон занимает всю ширину (`faq--solo`). Справа — группы по категориям; категория подписана моно-`h3` с линией, а не отдельной карточкой.

- Пропсы: `entries`, `items` (запасной набор), `slug`, `city`, `category`, `title`, `eyebrow`, `subtitle`, `illustration`, `blocks`, `id`, `class`. `id` — префикс id элементов: два FAQ на одной странице не совпадают.
- Аккордеон собран на нативных `details/summary`, поэтому ответы лежат в DOM до раскрытия и видны поисковику; без скрипта раскрытие работает штатно. Скрипт добавляет телу `id`, на `summary` — `aria-controls` и `aria-expanded`, и анимирует раскрытие 180 мс; при `prefers-reduced-motion` анимации нет (`site/src/components/ui/Faq.astro:139-173`).
- Плюс/минус — квадрат 24 px на `--radius-sm`; раскрытый вопрос меняет обводку на `--color-accent-line` и тень на `--card-shadow-hover`, `summary:focus-visible` получает контур 2 px (`:263-288`).
- Пустой результат — текстовое состояние `faq__empty-text` с пунктирной рамкой, а не пустая рамка аккордеона.
- Где стоит: главная (`site/src/components/home/FaqSection.astro`, слаг `index`, запасной набор — вопросы коллекции `faq`), `/drivers`, `/chats`, `/avtopomoshch`, `/ceny-na-benzin`, `/queue` через `site/src/components/pages/QueueContent.astro` (там же `city`). На боевых страницах компонент получает записи `faq-items` (`entries` + `slug`, где подключены) и запасной набор страницы; `blocks` с утверждённым SEO-текстом берётся из `site/src/lib/seo-blocks.ts`.
- `FAQPage` страницы собирается тем же отбором (`faqGroupsFor` → `flattenFaqGroups` → `faqPageJsonLd`), поэтому разметка совпадает с видимыми вопросами, а не с полной коллекцией; на главной для этого есть `homeFaqGroups` (`site/src/lib/home.ts:87-94`).

## SEO-текст на блоках

`site/src/components/ui/SeoText.astro` — типизированный текст: `heading`, `paragraph`, `list`, `callout`. Тип блока — единственный источник вёрстки; markdown не парсится, поэтому разметка остаётся под контролем, а лишней зависимости нет.

| Блок | Поля | Вид |
| --- | --- | --- |
| `heading` | `text`, `level: 2\|3` | `h2`/`h3` на `--font-size-h3` и `--line-height-title` |
| `paragraph` | `text`, `lead` | 18px / 1.75 по `--prose-*`; `lead` — крупнее и темнее остальных |
| `list` | `items[]`, `ordered` | маркеры возвращены явно (глобально у списков `list-style: none`), маркер `--color-accent` |
| `callout` | `text`, `title`, `tone: accent\|neutral` | врезка: бордер 1 px, левая полоса 3 px акцентом, радиус `--card-radius`, фон `--color-surface-muted` |

Три источника дают один вид:

1. пропс `blocks` — массив или JSON-строка;
2. `source` — запись CMS: массив в `blocks` или `{ values: { blocks } }`;
3. слот по умолчанию — ручная вставка в `.astro`.

Нормализация — `parseSeoBlocks` (`site/src/lib/seo-text.ts`): не-объект, неизвестный тип, пустой текст и пустой список пропускаются с предупреждением в консоль сборки, остальной текст рендерится; битый JSON даёт пустой набор, а не исключение. Колонка не растягивается на всю страницу: `max-inline-size: var(--measure)` 820 px.

Где стоит: левая колонка `Faq` (пропс `blocks`) и витрина `/dev/primitives`. Утверждённые тексты лежат не в CMS, а в `site/src/lib/seo-blocks.ts`: ключ — слаг страницы (`drivers`, `avtopomoshch`, `ceny-na-benzin`, `queue`), значение — массив `SeoTextBlock`. Формулировки при переносе не правятся: их утвердил владелец сайта, вёрстку задаёт только тип блока.

## Графические приёмы

### Линейки и разделение секций

В начале секции стоит ровно один `RulerDivider` (`site/src/components/ui/RulerDivider.astro`): вертикальные штрихи 1px, шаг и высота — `--ruler-gap` и `--ruler-height` 12px, цвет — `--ruler-color` `#e0e0e0`, на тёмной секции и в футере — `inverse` (`--ruler-color-inverse`, белый 20%). Компонент `aria-hidden`, `pointer-events: none`, ширину задаёт обёртка снаружи, поэтому линейка не влияет на раскладку. Используется в услугах, помощи на трассе, городах, «почему мы» (`inverse`), безопасности, партнёрах, кейсах, блоге, FAQ и футере. Второй линейки в той же секции не бывает; у hero разделитель — волосяная линия `border-block-end` (`site/src/components/home/HeroSection.astro:120-124`), а у карты, цифр, отзывов, CTA и футер-навигации отдельной линейки нет: секцию опознают рамка карты, тёмная полоса фона или приглушённая панель.

Шов между секциями — линия: границы блоков рисуются обводкой 1px. Для этого есть два токена одной толщины: `--border-shell` (`--color-border` `#e0e0e0`, рамка блока) и `--border-hairline` (`--card-border`, волосок карточек и стыков); оба объявлены в `site/src/styles/global.css:216-217`, но `--border-shell` пока никем не взят. Новый оттенок под линию не заводится, новый литерал `1px solid …` в компоненте — расхождение.

### Тени

Тени работают как иерархия глубины, а не как декор. Тайл стоит на `--card-shadow`; кликабельный тайл на наведении и фокусе поднимается на `--card-lift` и берёт `--card-shadow-hover`, на фокусе — ещё и кольцо `--card-shadow-focus` (`site/src/components/ui/Card.astro:180-190`). Вопрос FAQ меняет тень при раскрытии, а не при наведении: раскрытие — это состояние содержимого, курсор здесь ни при чём (`site/src/components/ui/Faq.astro:263-266`). Старые `--shadow-card`, `--shadow-lift` и `--shadow-pop` остались только у слоёв над страницей: плавающие карточки `ui/FloatingCard.astro`, город в шапке, мега-меню, карточка цифр, калькулятор, кнопка-акцент (`site/src/components/ui/Button.astro:93`). Новая тень в компоненте не заводится: только `--card-shadow*` или один из трёх старых токенов (`site/src/styles/global.css:249-251`).

### Декор

Декоративные слои не попадают ни в дерево доступности, ни в текст для поиска:

- `DecorBackground` (градиенты и SVG-паттерны) — `aria-hidden="true"` и `pointer-events: none`, лежит абсолютом под контентом; паттерны идут с пустым `alt` из реестра;
- непрозрачность сеток и точек — не выше `--pattern-opacity-grid` 0.08, россыпи инструментов — не выше `--pattern-opacity-scatter` 0.06;
- `GiantWord` — настоящий текст, но `aria-hidden`, уровней `h1`–`h6` не занимает и обрезается своим контейнером;
- `RulerDivider`, водяной знак футера, сетка кругов «как это работает», подпись-таблетка метки на карте — `aria-hidden`;
- декор никогда не лежит на LCP-элементе: первый экран освещает CSS-градиент без файла, приоритетная иллюстрация hero (`MediaImage priority`, `fetchpriority="high"`) идёт отдельно, а паттерн — под ней с непрозрачностью 0.06 (`site/src/components/home/HeroSection.astro:195-205`); картинки фонов ниже первого экрана грузятся лениво;
- в `h1` и `h2` попадают только реальные заголовки: гигантское слово и подписи-надзаголовки — `p` и `span`.

## Шапка и мега-меню

Шапка липкая, фон `--color-header`, высота 72 px (на ≤768 — 64 px). Слева логотип; справа — навигация с кнопкой «Все разделы», выбор города, вход, CTA «Оставить заявку» и пилюля-ссылка на телеграм-бота `@help_zarulem_bot`; на узких экранах — `MobileMenu.astro`, собранный сервером.

- **Бот — вторичное целевое действие.** Пилюля «Заказать в боте» стоит рядом с тёмной кнопкой «Оставить заявку»: светлая поверхность `--color-surface` с обводкой `--color-border` на `--color-header`, текст `--color-text`, иконка `telegram` из `ui/Icon.astro`, радиус `--radius-md`; hover и `:focus-visible` — акцентная обводка и текст `--color-accent-dark`. На 1181–1360 px подпись укорачивается до «Бот», на ≤840 px пилюля скрыта — там она живёт в мобильном меню под «Оставить заявку». Та же подпись «Заказать в боте» повторяется вторичной ссылкой в hero рядом с «Выбрать услугу» и пилюлей с ником в футере; CTA-секция ведёт на бота основной кнопкой.

- **Город в шапке.** `CityPicker` — `details`/`summary` без JS: подпись — название текущего города из `Astro.locals.city`, без города — «Город»; текущий город в списке отмечен `aria-current="page"` и показывается, даже если не попал в топ-10 по населению.
- **Триггер — кнопка.** «Все разделы» — `<button type="button" aria-expanded="false" aria-controls="mega-panel">`, а не ссылка: открывает панель по клику, Enter и Space, `aria-expanded` меняется вместе с состоянием. Escape, клик вне меню и повторный тап закрывают панель; Escape возвращает фокус на кнопку.
- **Панель не гаснет на пути к пункту.** У контейнера `.mega` невидимый отступ 18 px (`padding-block` с отрицательным `margin-block`), поэтому область наведения доходит до панели; у самой панели сверху ещё 8 px прозрачного `padding` — это часть панели, а не мёртвая зона. Вместо `display: none` — `visibility` + `opacity`, поэтому панель остаётся в документе и не мигает. Закрытие по уходу курсора отложено на 150 мс, открытие и отмена закрытия — по `pointerenter`/`focusin`. Состояние живёт в классе `.mega--open`, а не в CSS `:hover`, поэтому без скрипта панель не открывается — меню открывает только скрипт.
- **Сетка панели.** Пять колонок групп (услуги, топливо, города, партнёры и карты, полезное), ссылка «Все разделы → /goroda» внизу панели и промо-карточка 264 px справа.
- **Промо-карточка — блог.** Берётся последний опубликованный пост: заголовок, описание из `seo.description`, обложка 320×180 (`loading="lazy"`, `decoding="async"`), если она заполнена. Без поста карточка показывает заглушку «Блог» и ссылку «Все статьи» на `/blog`; сама ссылка ведёт на рубричный адрес поста.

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
| #2fbd85 на #ffffff | 2.40:1 | только подложка, маркер, подсветка; текстом не используется |
| #14875d на #ffffff | 4.51:1 | мятный текст, AA |
| #14875d на #e6faf1 | 4.15:1 | не AA для мелкого кегля → только крупный (хвост 11.3 change #54) |
| #14875d на #bfeeda | 3.54:1 | только декор |
| #191919 на #e9fbf2 / #e6faf1 | 16.36 / 16.17:1 | текст цитаты и мятных подложек, AA |
| #b91c1c на #ffffff; #9b1c1c на #fdecec | 6.47 / 7.14:1 | ошибки форм |

### Правила применения

- Мелкий моно на `#e9eef2` и `#e2e7eb` — только `#3c3d3d` (`--color-text-soft`); на белом — `#6d7072` (`--color-muted`).
- Мелкий текст футера — `#ffffff`; `#b2caec` (`--color-footer-text`) только на крупном кегле.
- Первая строка двухтонного заголовка — `#6d7072`, не `#9aa0a6`: у `--color-heading-dim` 2.64:1, он остаётся декором.
- Мятный текст — только `--color-mint-dark` на белом; `--color-mint` на белом 2.40:1, поэтому он живёт только в подложках, маркерах и подсветке.

Токены `--color-success` `#1f7a45`, `--color-tab` `#c9cdd1`, `--color-icon-bg` `#f0f0f0` и `--color-bar-empty` `#d9d9d9` в замеренную таблицу не входят: отношения для них не считались и не заявляются.

## Ассеты и лицензии

Новая картинка берётся только со склада `media-assets` через `assets_search`: по `object_key` файл скачивается вебхуком `https://n8n.w1do.ru/webhook/assets-file?object_key=…`, прогоняется через `svgo --multipass` с сохранённым `viewBox` и ложится в `site/public/media`. Хотлинк вебхука не используется; рисовать декор вместо скачивания можно только для иконок интерфейса в `ui/Icon.astro` (см. «Свои SVG»). Подключение одно: запись в реестре `site/src/lib/media/assets.ts` (путь, ширина и высота из `viewBox`, русский alt), в разметке — `ui/MediaImage.astro` или поле `icon` у `Card`; прямой путь `/media/…` в компоненте — расхождение. Тест `site/tests/media-assets.test.ts` сверяет реестр с файлами: существование, размеры по `viewBox`, alt у содержательных картинок и отсутствие внешних адресов.

Правила alt:

- содержательная иллюстрация — русский alt из реестра, описывающий смысл, а не файл;
- декоративный слой (фон, паттерн, декор CTA) — пустой `alt`, слой дополнительно `aria-hidden`;
- иконка рядом с заголовком — пустой `alt`: имя даёт текст, поэтому `Card` рисует свой `icon` как `alt=""`, `size={26}` внутри плашки; интерфейсные иконки идут инлайном из `ui/Icon.astro` и без `title` скрыты от скринридера;
- `MediaImage` по умолчанию `loading="lazy"`; `priority` ставится только на LCP-картинку первого экрана.

### Новые ассеты

Пять файлов — единственное пополнение реестра в этом изменении, все лежат в `site/public/media` и заведены в `site/src/lib/media/assets.ts`:

| Файл | Ключ реестра | alt | Где используется |
| --- | --- | --- | --- |
| `ill-support-chat.svg` (192×192) | `media.illustrations.supportChat` | Оператор поддержки отвечает на вопрос водителя | Левая колонка `Faq` на главной, `/drivers`, `/chats`, `/avtopomoshch`, `/ceny-na-benzin`, `/queue` |
| `icon-support-chat.svg` (24×24) | `media.icons.supportChat` | Чат водителей | Карточка «Городские чаты водителей» в блоке об очередях (`site/src/components/pages/QueueContent.astro:95`) |
| `icon-calculator.svg` (24×24) | `media.icons.calculator` | Расчёт цены | Карточка «Где есть бензин и сколько он стоит» на `/chats` |
| `icon-schedule.svg` (24×24) | `media.icons.schedule` | Время наблюдения | Карточка «Очереди, лимиты и работа колонок» на `/chats` |
| `icon-delivery-truck.svg` (24×24) | `media.icons.deliveryTruck` | Доставка топлива | Карточка «Курьеры и доставка топлива» на `/chats` |

Набор и лицензия этих файлов в репозитории не записаны — действует общее правило раздела: до подтверждения владельцем склада ассет остаётся, при запрете заменяется своим SVG той же толщины 1.5 (см. «Лицензии наборов» и открытый вопрос 1).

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

В `site/src/components/ui/Icon.astro` 41 имя; интерфейсные иконки лежат там inline, файлов не требуют и наследуют цвет через `currentColor`. Таблица ниже — только те, что нарисованы в проекте, когда библиотека не дала нужной формы в толщине 1.5: лицензия на них — своя работа в ZaRulem. Остальные имена сведены к той же сетке 24×24 и штриху 1.5. Файлы реестра (`media.icons.*`) в плашку `Icon` не подставляются: они нужны там, где карточка принимает готовую картинку через `Card icon`.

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

Декоративные SVG уложены в 30 КБ после svgo: самый тяжёлый — `bg-tools-scatter.svg` 28.7 КБ (45 групп, россыпь из 161 контура); чтобы попасть в бюджет, у него уменьшена точность координат пути до целых, у остальных она стандартная. Иллюстрации крупнее и в бюджет декора не входят: `ill-globe-map.svg` 61.1 КБ, `ill-support-chat.svg` 21.6 КБ, `ill-phone-navigation.svg` 12.2 КБ, `ill-electric-car.svg` 12.0 КБ; они выводятся через `ui/MediaImage.astro` с `loading="lazy"` и размерами из реестра, поэтому в критический путь не попадают.

## Открытые вопросы

1. **Лицензии ассетов склада.** Метаданные склада не отдают поле лицензии, файлы лицензий по путям наборов недоступны (подробно — «Лицензии наборов»). Право коммерческого использования по каждому набору подтверждает владелец склада; до подтверждения ассет либо остаётся, либо заменяется своим SVG той же толщины 1.5.
2. **Источник телефона для шапки.** `site/src/components/layout/Header.astro` принимает пропс `phone` и рисует из него моно-подпись «Звонок: …», но `site/src/components/layout/BaseLayout.astro:90` этот пропс не передаёт (проп объявлен в `Header.astro:25`): поля с телефоном в CMS нет, поэтому блок не рендерится. Нужно поле настроек проекта (или записи контактов) в CMS — до него телефон в шапке не появляется.
3. **Надзаголовок секции.** У коллекции `home-sections` девять полей (`subtitle`, `kind`, `layout`, `body`, `items`, `image`, `background_color`, `sort`, `is_published`), поля «надзаголовок» нет, поэтому подписи секций фиксированные и зашиты в компонентах: «Услуги», «Трасса», «Почему мы», «География», «Безопасность», «Партнёры», «Кейсы», «Блог», «Вопросы», «Порядок». Редактор меняет только `title`; надзаголовок приходит пропсом `eyebrow` у `SectionTitle`, литералом в компоненте. Чтобы подписи стали редактируемыми, нужно поле в CMS и передача его в `eyebrow`.
4. **Два токена линии вместо одного.** Линия живёт в двух записях: `--border-shell` (`1px solid --color-border` `#e0e0e0`) и `--border-hairline` (`1px solid --card-border`). Потребитель у волоска один — верхняя граница баннера поста; `--border-shell` не взят никем, и секции по-прежнему пишут `1px solid var(--color-border)` руками. Нужно выбрать один токен и перевести на него секции — правка заденет все компоненты, поэтому не сделана.
5. **Подложка карты — OpenStreetMap, а не Carto Positron.** Референс предполагает светлые монохромные тайлы Carto Positron, но без ключа Carto отдаёт тайлы с водяными знаками. Сейчас остров ходит на `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`, а монохромность даёт CSS-фильтр. Переключение — одна константа `TILE_URL` (`site/src/components/home/HomeMapCanvas.tsx:12`): с ключом Carto или другого стиля меняется только адрес подложки, метки и ссылки остаются.
6. **Иллюстрации реестра используются повторно.** В реестре 58 записей (`site/src/lib/media/assets.ts`), и почти все заняты секциями главной: свободных под новые блоки нет. Поэтому одни и те же иллюстрации появляются в разных местах (например, `electricCar` — в отзывах, услугах и статьях), а иконки интерфейса рисуются своим SVG той же толщины 1.5 и `currentColor` — иначе на странице оказываются две разные графические системы.
7. **FAQ и SEO-текст без CMS-наполнения.** Коллекция `faq-items` зарегистрирована в коде, но в CMS ещё не наполнена: `loadFaqItems` пишет одно предупреждение на процесс, отдаёт пустой набор, и страницы показывают запасные наборы из кода. SEO-тексты FAQ живут в коде (`site/src/lib/seo-blocks.ts`), а не в записи CMS: чтобы редактор правил их сам, нужно поле блоков и перенос текстов; до этого правка текста — правка кода.
8. **Паттерн шапки секции включён только на витрине.** `SectionTitle` умеет `decor="grid|dots"` и слот `illustration`, но ни одна секция production их не передаёт: везде линейка. Включать паттерн на SEO-страницах нужно осознанно — фон под текстом утяжеляет длинный документ.
9. **Фокус на тайле без `href`.** `blog-card` получает подъём только по `:hover`, клавиатурный фокус виден на ссылке заголовка, а не на тайле (`:focus-within` не заведён). Пока так: растянутая ссылка остаётся единственной целью, но состояние тайла и состояние ссылки расходятся.
