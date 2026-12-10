# Tasks

## 1. Раскладка: панель и закреплённая карта

- [ ] 1.1 Секция — сетка двух колонок на ≥1024 (`minmax(0, 1fr) minmax(0, 1.05fr)`), на ≤1023 одна колонка с картой первой; правая колонка `position: sticky` с верхней привязкой из токена — `site/src/components/home/MapSection.astro:264-311`
- [ ] 1.2 Панель: `map__head` со значком-целью, двухтонный `h2` из CMS, подзаголовок, строка счётчика `citiesCountLabel` и строка выбранной точки `[data-map-selected]` — `site/src/components/home/MapSection.astro:47-71`
- [ ] 1.3 Удалить плавающую карточку `map__float` и её стили; ссылку «Все города» оставить в списке городов — `site/src/components/home/MapSection.astro:82-93`, `:313-368`
- [ ] 1.4 Рамка карты: высота `clamp(280px, 46vh, 520px)` вместо `aspect-ratio` 1440/620, плейсхолдер без счётчика; радиус и обводка из токенов — `site/src/components/home/MapSection.astro:73-80`, `:268-311`
- [ ] 1.5 Перенести топ-5 городов, поиск и ссылку «Все города» в панель, существующий скрипт `setupSearch` оставить рабочим — `site/src/components/home/MapSection.astro:95-135`, `:166-213`
- [ ] 1.6 Адаптив: карточки партнёров двумя колонками на ≥768 и одной ниже, горизонтальной прокрутки страницы нет — `site/src/components/home/MapSection.astro`

## 2. Управление картой

- [ ] 2.1 Свои кнопки «Увеличить», «Уменьшить», «Моё местоположение», «Показать все города» поверх полотна; `zoomControl={false}` остаётся — `site/src/components/home/HomeMapCanvas.tsx:71-82`
- [ ] 2.2 Иконки `plus` и `minus` в реестр `ui/Icon`, «Моё местоположение» — `target`, сброс — `map` — `site/src/components/ui/Icon.astro:7-48`
- [ ] 2.3 Геолокация через `navigator.geolocation.getCurrentPosition` (`enableHighAccuracy: false`, таймаут 8000): успех ставит точку, отказ и отсутствие API дают сообщение в `role="status"`, кнопка с `aria-busy` и `disabled` — `site/src/components/home/HomeMapCanvas.tsx`
- [ ] 2.4 «Показать все города» возвращает `fitBounds` с `BOUNDS_OPTIONS` (`padding: [32, 32]`, `maxZoom: 7`) — `site/src/components/home/HomeMapCanvas.tsx:16`
- [ ] 2.5 Колесо: `scrollWheelZoom` включается после `pointerdown`/`focus` и выключается при уходе; `Ctrl`/`⌘` работает всегда; подсказка-оверлей гаснет после первого включения — `site/src/components/home/HomeMapCanvas.tsx`, `site/src/components/home/HomeMap.css`
- [ ] 2.6 Сохранить `prefers-reduced-motion` для смены вида и попапов — `site/src/components/home/HomeMapCanvas.tsx:42-44`, `:79-81`

## 3. Выбор точки и обратное геокодирование

- [ ] 3.1 `MapSection.astro` читает `Astro.locals.city`, находит метку по `routes.city(slug)` и отдаёт острову `initial` — `site/src/components/home/MapSection.astro`, `site/src/middleware.ts:52`
- [ ] 3.2 Клик по карте ставит `selected`, маркер «Ваша точка» перетаскивается, `dragend` обновляет точку и панель — `site/src/components/home/HomeMapCanvas.tsx`
- [ ] 3.3 Метка города — кнопка `<button type="button">` вместо `<a>`; клик, Enter и Space ставят точку и открывают попап, текст CMS экранируется — `site/src/components/home/HomeMapCanvas.tsx:28-40`
- [ ] 3.4 Попап: название, «Услуги города →» (`routes.city`), «Оставить заявку здесь», адрес или координаты с четырьмя знаками, закрытие по Esc и клику по карте — `site/src/components/home/HomeMapCanvas.tsx`
- [ ] 3.5 Строка выбранной точки в панели и пересчёт порядка карточек по точке — `site/src/components/home/MapSection.astro` (скрипт секции)
- [ ] 3.6 Прокси `GET /api/geocode/reverse`: валидация `lat`/`lon`, Nominatim с `User-Agent` из `SITE_URL`, таймаут 4 с, кэш в памяти 500 записей на сутки, ответ `{ address }` — `site/src/pages/api/geocode/reverse.ts`, `site/src/lib/geocode.ts`
- [ ] 3.7 При отказе прокси показывать координаты и не блокировать кнопку заявки — `site/src/components/home/HomeMapCanvas.tsx`

## 4. Карточки ближайших сервисов

- [ ] 4.1 `homeMapPartners(partners, points)`: города через `readSlugList(values.cities)` → координаты, Haversine, минимум по городам, фолбэк на `latitude`/`longitude` записи, партнёр без координат в конце — `site/src/lib/home-map.ts`
- [ ] 4.2 Данные карточки: логотип `readMedia` или монограмма `initialsOf`, услуги `readSlugList(values.services)`, город, скидка, телефон, `routes.partner(slug)` — `site/src/lib/home-map.ts`, `site/src/components/home/hero-partners-data.ts:24-48`
- [ ] 4.3 Сетка карточек 2 в ряд: крупный акцентный бейдж скидки, теги услуг до трёх, строка «Город · ≈ N км», кнопки «Оставить заявку» и «Обратиться в сервис» (`tel:` либо страница партнёра) — `site/src/components/home/MapSection.astro`
- [ ] 4.4 Топ-6 сервером и клиентом, «Показать ещё» по шесть, поиск по названию и услуге по всему списку; JSON-индекс `[data-map-partners]` — `site/src/components/home/MapSection.astro` (скрипт секции)
- [ ] 4.5 Пустое состояние «Рядом пока нет партнёров — оставьте заявку, подберём исполнителя» с кнопкой; без JS — шесть карточек по городу запроса — `site/src/components/home/MapSection.astro`

## 5. Модалка заявки

- [ ] 5.1 Нативный `<dialog>` в разметке секции: заголовок, поля, чипы проблем, блок местоположения, блок партнёра, согласие со ссылкой `routes.cmsPage('privacy-policy')`, honeypot, кнопки «Отправить» и «Закрыть» — `site/src/components/home/MapSection.astro`
- [ ] 5.2 Открытие по `[data-map-lead-open]` с `data-partner`, `data-point`, `data-address`; событие `home-map:lead` от острова; `showModal`, Esc, клик по фону, возврат фокуса — `site/src/components/home/MapSection.astro` (скрипт секции)
- [ ] 5.3 Маска телефона `+7 (999) 000-00-00`, проверка 11 цифр, чипы проблемы, e-mail по шаблону из `pages/api/leads.ts`, обязательные имя, проблема и согласие; ошибки с `aria-invalid` и `aria-describedby` — `site/src/lib/map-lead.ts`, `site/src/pages/api/leads.ts:22`
- [ ] 5.4 Кнопка «Определить моё местоположение»: координаты и адрес подставляются, при отказе сообщение, введённое не затирается — `site/src/components/home/MapSection.astro` (скрипт секции)
- [ ] 5.5 Состояния: отправка (`disabled`, `aria-busy`), успех с номером заявки и ссылкой на бота (`botUrl`, фолбэк `/request`), ошибки 422 по полям, 429, недоступность — `site/src/components/home/MapSection.astro`, `site/src/lib/leads.ts:5-12`
- [ ] 5.6 Доступность: `aria-labelledby`, нативная ловушка фокуса `<dialog>`, `role="status"` у результата, фокус на первом невалидном поле — `site/src/components/home/MapSection.astro`

## 6. Отправка в leads

- [ ] 6.1 `submitLead` возвращает `{ id: string | null }` из ответа `/api/leads` (201 `{ok, id}`), существующие вызывающие места не меняются — `site/src/lib/leads.ts:48-86`
- [ ] 6.2 `buildMapLeadRequest`: `source: 'home-map'`, `subject: 'Заявка с карты'`, `message` через `leadMessage(problem, [address, city])`, `details` с `lat`, `lon`, `address`, `city`, `partner_slug`, `partner_name`, `discount` — `site/src/lib/map-lead.ts`, `site/src/lib/leads.ts:101-107`
- [ ] 6.3 Проверить путь до платформы без правок `pages/api/leads.ts`: 201, 400/422 с `details`, 429 с `Retry-After`, 502/503 — `site/src/pages/api/leads.ts:185-250`

## 7. Тесты

- [ ] 7.1 Расстояние и ранжирование: Haversine по городам, минимум по городам партнёра, координаты партнёра важнее городов, партнёр без координат в конце, топ-6 — `site/tests/home-map.test.ts`
- [ ] 7.2 Маска телефона и валидация полей: 11 цифр, формат, обязательные поля, согласие — `site/tests/map-lead.test.ts`
- [ ] 7.3 Сборка payload: `source`, тема, сообщение из проблемы и адреса, `details` с и без партнёра, honeypot — `site/tests/map-lead.test.ts`
- [ ] 7.4 Прокси геокодирования: диапазоны координат и 400, разбор `display_name`, кэш без второго запроса, отказ апстрима 5xx, отсутствие `Set-Cookie` города — `site/tests/geocode-reverse.test.ts`
- [ ] 7.5 Разметка секции: панель и карта, отсутствие `map__float`, счётчик в панели, топ-5 и поиск городов, карточки с бейджем скидки, `<dialog>` и его поля — `site/tests/home-map-section.test.ts`
- [ ] 7.6 Литералы цвета: `MapSection.astro` и `HomeMap.css` без `#…`, `rgb(`/`rgba(` и числовых радиусов — `site/tests/home-map-section.test.ts`

## 8. Проверки и документация

- [ ] 8.1 `cd site && npm run check` — 0 ошибок `astro check` и TypeScript
- [ ] 8.2 `cd site && npm run lint` — 0 ошибок ESLint
- [ ] 8.3 `cd site && npm test` — все тесты зелёные, включая новые карту, модалку и геокодирование
- [ ] 8.4 `cd site && npm run build` — сборка проходит, exit 0
- [ ] 8.5 Ручная проверка 1440 и 390: закреплённая карта, клавиатура, колесо с `Ctrl`/`⌘`, отключённый JS, `prefers-reduced-motion`, отсутствие горизонтального скролла
- [ ] 8.6 `docs/design.md` — секция карты: раскладка, управление, карточки, модалка и токены
- [ ] 8.7 `docs/architecture.md` §4 — прокси `/api/geocode/reverse` и путь заявки с карты (source `home-map`)
