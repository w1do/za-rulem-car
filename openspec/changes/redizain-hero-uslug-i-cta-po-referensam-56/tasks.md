# Tasks

## 1. Hero: тёмная панель и стопка партнёров

- [x] 1.1 Собрать тёмную скруглённую панель: фон `--gradient-panel`, тень `--shadow-panel`, радиус `--radius-panel` 34 px, внутренние отступы по референсу; токены `--color-panel-*`, `--radius-panel-card`, `--pattern-dots-panel` и `--mask-dots-panel` — `site/src/components/home/HeroSection.astro`, `site/src/styles/global.css:154-173`
- [x] 1.2 Левая колонка: пилюля-надзаголовок моно-капсом, `h1` из CMS двумя строками (деление по словам, предлоги не висят) с акцентным первым словом `--color-panel-accent`, лид, кнопка-таблетка со стрелкой в белом круге — `site/src/components/home/HeroSection.astro:38-113`
- [x] 1.3 Правая колонка: стопка карточек с `scroll-snap-type: x mandatory`, симметричным `padding-inline` и притушёнными соседями (`opacity: 0.42`) — `site/src/components/home/HeroPartnersCarousel.astro:47-96`, `:258-300`
- [x] 1.4 Карточка партнёра: логотип или монограмма из инициалов, имя, скидка, короткая цитата, подпись «N городов/услуг», ссылка `routes.partner(slug)` на всю карточку; данные сводит `hero-partners-data.ts`, лимит — шесть партнёров — `site/src/components/home/HeroPartnersCarousel.astro:66-92`, `site/src/components/home/hero-partners-data.ts:22`
- [x] 1.5 Две круглые кнопки 40 px с `aria-label` и `aria-controls`; ванильный скрипт центрирует активную карточку и синхронизирует подпись в нижней полосе, `behavior: 'auto'` при `prefers-reduced-motion` — `site/src/components/home/HeroPartnersCarousel.astro:26-46`, `:99-183`
- [x] 1.6 Точечная сетка фоном правой колонки: `--pattern-dots-panel` с шагом 12 px и маской `--mask-dots-panel`, слой `aria-hidden` и `pointer-events: none` — `site/src/components/home/HeroSection.astro:117-120`, `:370-380`
- [x] 1.7 Светлая полоса с косым вырезом под панелью: подпись активного партнёра плюс бегущая лента городов `content.cities` со ссылками `routes.city`, дубль списка `aria-hidden` с `tabindex="-1"`, пауза на наведении, `animation: none` при `prefers-reduced-motion` — `site/src/components/home/HeroSection.astro:124-186`, `:463-474`, `:552-560`
- [x] 1.8 Удалить старый hero: фото-сцену `MediaMask`, плавающие карточки и паттерн вместо панели; шаблонный заголовок без записи CMS получает тот же вид — `site/src/components/home/HeroSection.astro`

## 2. Услуги: статичная сетка 4 колонки

- [x] 2.1 Заменить ленты на статичную сетку: `repeat(4, minmax(0, 1fr))`, две колонки на ≤1024, одна на ≤640 — `site/src/components/home/ServicesSection.astro:231-263`
- [x] 2.2 Карточка `ServicesCard.astro`: плашка `--color-surface-muted`, иконка 40 px, круглая стрелка `arrow-right`, пилюля-тег ветки, заголовок, описание с `line-clamp: 4`, цена моно — `site/src/components/home/ServicesCard.astro`
- [x] 2.3 Состояние наведения и фокуса: белая плашка, акцентная рамка 2 px, тень `--card-shadow-hover`, акцентный круглый бейдж-стрелка; то же на `:focus-visible` — `site/src/components/home/ServicesCard.astro:52-70`, `:104-113`
- [x] 2.4 Иконка по слагу и ветке: `battery`, `defrost`, `bolt`, `toolbox`, `tow-truck`, `canister`, `fuel`, фолбэк ветки — `site/src/components/home/ServicesSection.astro:41-57`
- [x] 2.5 Порядок карточек из `readSlugList(section.values.items)`, услуги вне списка не выводятся, пустой `items` — фолбэк на все услуги — `site/src/components/home/ServicesSection.astro:60-65`
- [x] 2.6 Ограничение сетки шестнадцатью карточками (`MAX_CARDS`) и кнопка «Все услуги города» под сеткой — `site/src/components/home/ServicesSection.astro:31`, `:160-164`
- [x] 2.7 Сохранить ссылки на услуги города (`routes.serviceInCity` с фолбэком на `routes.cityServicesGroup`) и один `h2`; остров `ServicesCarousels.tsx` и его CSS удалены — `site/src/components/home/ServicesSection.astro:79-92`

## 3. CTA: акцентная полоса с роботом

- [x] 3.1 Акцентная полоса во всю ширину контейнера: фон `--color-accent`, радиус `--radius-band` 20 px, отступы `clamp(28px, 3.4vw, 48px)`, диагональные градиенты на `color-mix` из акцентных токенов, слой `aria-hidden` — `site/src/components/home/CtaSection.astro:39-99`
- [x] 3.2 Левая колонка: белая пилюля-надзаголовок, `h2` из CMS, абзац, кнопка «Оставить заявку» — `site/src/components/home/CtaSection.astro:38-57`
- [x] 3.3 Кнопка ведёт на `getSiteEnv().botUrl`, при `null` — на `/request`; для внешнего адреса `target="_blank"` и `rel="noopener noreferrer"`, скрытая подпись о новой вкладке — `site/src/components/home/CtaSection.astro:28-30`, `:44-56`
- [x] 3.4 Робот справа: `media.illustrations.robot` (`ill-robot.svg`), `alt=""`, слой `aria-hidden`, гало и искры декоративные, размер `clamp(200px, 22vw, 340px)` — `site/src/components/home/CtaSection.astro:31`, `:59-64`, `site/src/lib/media/assets.ts:115-116`
- [x] 3.5 Удалить `GiantWord` «ЗА РУЛЁМ», форму телефона `[data-lead-form]`, honeypot, блок статуса и скрипт `submitLead` из секции — `site/src/components/home/CtaSection.astro`
- [x] 3.6 Состояния и адаптив: hover кнопки, белое фокусное кольцо на акценте, одна колонка на ≤1024, кнопка на всю ширину на ≤640 — `site/src/components/home/CtaSection.astro:160-198`, `:262-275`

## 4. Переменная окружения BOT_URL

- [x] 4.1 Добавить `'BOT_URL'` в `EnvKey`, строку в `metaEnv`, поле `botUrl: string | null` в `SiteEnv` и чтение через `readHttpUrl` (только `http:`/`https:`) — `site/src/lib/env.ts:21`, `:41`, `:65-74`, `:102-106`, `:124`
- [x] 4.2 Добавить строку `BOT_URL=` в образец окружения с комментарием про фолбэк `/request` и запрет коммита значения — `site/.env.example:31-33`
- [x] 4.3 Передать `BOT_URL` в сервис `site` в compose и завести строку в корневом `.env.example`; значение в git не попадает — `docker-compose.yml:76`, `.env.example:51`
- [ ] 4.4 Прописать фактический адрес бота в прод-окружении (`BOT_URL` в корневом `.env` на хосте) и проверить кнопку на живом сайте — без значения кнопка ведёт на `/request`

## 5. Тесты

- [x] 5.1 Hero: ровно один `h1` из CMS с акцентным словом, стопка из `content.partners`, монограмма при пустом логотипе, ссылка на страницу партнёра — `site/tests/home-hero.test.ts:117-175`
- [x] 5.2 Hero: доступность карусели (`aria-label` кнопок, `aria-controls`), лента городов с дублем `aria-hidden` и ссылками `/<city>`, `animation: none` при `prefers-reduced-motion` — `site/tests/home-hero.test.ts:177-236`
- [x] 5.3 Услуги: сетка из четырёх колонок, порядок из `items`, услуга вне списка не выводится, тег ветки, состояние наведения и фокуса — `site/tests/home-services-design.test.ts:249-370`
- [x] 5.4 CTA: `href` равен `BOT_URL` при заданном значении, `/request` при пустом и недопустимом, `target="_blank"` только для внешнего, нет формы телефона и `GiantWord` — `site/tests/home-footer-design.test.ts:137-165`
- [x] 5.5 Правило цвета: в файлах hero, услуг и CTA нет `#...`, `rgb(`/`rgba(`, числовых радиусов и литеральных шрифтов — `site/tests/home-hero.test.ts:238-252`, `site/tests/home-services-design.test.ts:392-400`
- [x] 5.6 Лимит карточек услуг (16) — `site/tests/home-services-design.test.ts:311-317`

## 6. Документация и приёмка

- [x] 6.1 `docs/design.md`: композиция, токены, состояния и доступность трёх секций — `docs/design.md` (раздел «Главная: hero, услуги и CTA»)
- [x] 6.2 `docs/architecture.md`: смена механизма услуг (ленты → сетка), стопка партнёров без острова, `BOT_URL` — `docs/architecture.md` §4, §5
- [x] 6.3 `docs/runbook.md`: строка про `BOT_URL` и фолбэк `/request` — `docs/runbook.md` §3
- [x] 6.4 `cd site && npm run check` — 0 ошибок `astro check` и TypeScript
- [x] 6.5 `cd site && npm run lint` — 0 ошибок ESLint
- [x] 6.6 `cd site && npm test` — 657 тестов зелёные, включая обновлённые hero, услуги и CTA
- [x] 6.7 `cd site && npm run build` — сборка проходит, exit 0
- [x] 6.8 Скриншоты главной 1440 и 390 рядом с референсами сняты и сверены: сетка, палитра из токенов, отсутствие горизонтального скролла страницы
