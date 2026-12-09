# Шаблоны URL za-rulem.org

Дата проверки: 2026-12-08. Источники: `url-registry.csv` (sitemap), `webmaster-queries.csv` (Яндекс Вебмастер, 14 дней), `nav_links` из `page-samples.json`, словарь городов/услуг из `inventory.md`. Полный реестр — `url-registry-full.csv` (1866 URL).

## 1. Итог

| Показатель | Значение |
|---|---|
| Уникальных URL | **1866** |
| Шаблонов путей | 47 |
| Из них с городом (`/{city}/…`) | 1710 |
| Городов в реестре | 294 |
| Источник sitemap | 120 |
| Источник Вебмастер | 1756 |
| Источник навигация | 335 |
| Клики за 14 дней | 471 |
| Показы за 14 дней | 17146 |
| Проверено HTTP | 529 (28%) |
| 200 / 404 / 301 в проверке | 257 / 265 / 7 |

Проверка кодов: браузерный User-Agent, `HEAD` (`GET` при 405), пауза 0,3 с. Сплошная проверка — 396 URL трёх шаблонов (`/{city}/ceny-na-benzin/{brand}/`, `/route/{road}/{from}-{to}/`, `/ceny-na-benzin/{brand}/`), остальные — выборка до 6 URL на шаблон.

## 2. Шаблоны

| Шаблон | URL | Городов | Клики | Показы | Пример | 200/404/301 |
|---|---|---|---|---|---|---|
| `/{city}/ceny-na-benzin/{brand}` | 348 | 182 | 55 | 2250 | `/abakan/ceny-na-benzin/gazpromneft` | 131/216/1 |
| `/{city}` | 293 | 293 | 55 | 2936 | `/abakan` | 6/0/0 |
| `/{city}/ceny-na-benzin` | 263 | 263 | 128 | 5859 | `/abakan/ceny-na-benzin` | 6/0/0 |
| `/{city}/services/tehpomosch/{service}` | 228 | 156 | 21 | 1391 | `/abakan/services/tehpomosch/prikurit-avto` | 6/0/0 |
| `/{city}/chat-voditeley` | 127 | 127 | 60 | 654 | `/abakan/chat-voditeley` | 6/0/0 |
| `/{city}/services/toplivo` | 125 | 125 | 84 | 1888 | `/abakan/services/toplivo` | 6/0/0 |
| `/{city}/drivers` | 52 | 52 | 9 | 182 | `/abdulino/drivers` | 6/0/0 |
| `/{city}/ochered-na-azs` | 50 | 50 | 4 | 184 | `/arkhangelsk/ochered-na-azs` | 6/0/0 |
| `/{city}/azs/{kind}` | 46 | 44 | 3 | 94 | `/arkhangelsk/azs/dorogie-zapravki` | 6/0/0 |
| `/route/{road}/{from}-{to}` | 43 | — | 0 | 108 | `/route/a-113/bronnitsy-zvenigorod` | 0/43/0 |
| `/{city}/services/toplivo/{service}` | 42 | 39 | 15 | 212 | `/arkhangelsk/services/toplivo/podvoz-benzina` | 6/0/0 |
| `/{city}/{page}` | 42 | 39 | 5 | 97 | `/anapa/queue` | 6/0/0 |
| `/{city}/chat-voditeley/{fuel}` | 34 | 29 | 5 | 70 | `/arkhangelsk/chat-voditeley/ai92` | 6/0/0 |
| `/blog/trassy/{road}` | 29 | — | 0 | 0 | `/blog/trassy/a-113` | 6/0/0 |
| `/route/{road}` | 29 | — | 7 | 302 | `/route/a-113` | 6/0/0 |
| `/{city}/services` | 22 | 22 | 6 | 56 | `/abakan/services` | 6/0/0 |
| `/drivers/{city}/{fuel}/{name}` | 18 | 16 | 1 | 31 | `/drivers/anapa/binzin/viktor` | 5/0/0 |
| `/{city}/services/tehpomosch` | 16 | 16 | 3 | 28 | `/anadyr/services/tehpomosch` | 5/0/0 |
| `/toplivnye-karty/{brand}` | 15 | — | 1 | 40 | `/toplivnye-karty/bashneft` | 5/0/0 |
| `/blog/{slug}` | 10 | — | 0 | 0 | `/blog/deficit-topliva-sochi-ai95-ai92` | 5/0/0 |
| `/ceny-na-benzin/{brand}` | 5 | — | 4 | 137 | `/ceny-na-benzin/gazpromneft` | 0/5/0 |
| `/{city}/about` | 4 | 4 | 1 | 12 | `/azov/about` | 0/0/4 |
| `/` | 1 | — | 1 | 497 | `/` | 1/0/0 |
| `/about` | 1 | — | 0 | 0 | `/about` | 1/0/0 |
| `/avtopomoshch` | 1 | — | 0 | 0 | `/avtopomoshch` | 1/0/0 |
| `/avtotovary/pokupka-avto/samye-krutye-tachki-v-mire.html` | 1 | — | 0 | 1 | `/avtotovary/pokupka-avto/samye-krutye-tachki-v-mire.html` | 0/1/0 |
| `/azs` | 1 | — | 0 | 0 | `/azs` | 1/0/0 |
| `/blog` | 1 | — | 0 | 0 | `/blog` | 1/0/0 |
| `/calculator` | 1 | — | 0 | 0 | `/calculator` | 1/0/0 |
| `/ceny-na-benzin` | 1 | — | 0 | 1 | `/ceny-na-benzin` | 1/0/0 |
| `/chat-voditeley` | 1 | — | 0 | 0 | `/chat-voditeley` | 0/0/1 |
| `/chat` | 1 | — | 0 | 15 | `/chat` | 1/0/0 |
| `/chats` | 1 | — | 0 | 10 | `/chats` | 1/0/0 |
| `/contacts` | 1 | — | 0 | 0 | `/contacts` | 1/0/0 |
| `/drivers` | 1 | — | 2 | 19 | `/drivers` | 1/0/0 |
| `/ochered-na-azs` | 1 | — | 1 | 37 | `/ochered-na-azs` | 1/0/0 |
| `/partners` | 1 | — | 0 | 0 | `/partners` | 1/0/0 |
| `/pochemu-neobhodima-predoplata` | 1 | — | 0 | 0 | `/pochemu-neobhodima-predoplata` | 1/0/0 |
| `/podbor-avtomobiley-iz-vladivostoka` | 1 | — | 0 | 0 | `/podbor-avtomobiley-iz-vladivostoka` | 1/0/0 |
| `/podbor-kontraktnyh-zapchastey-iz-vladivostoka` | 1 | — | 0 | 6 | `/podbor-kontraktnyh-zapchastey-iz-vladivostoka` | 1/0/0 |
| `/privacy-policy` | 1 | — | 0 | 0 | `/privacy-policy` | 1/0/0 |
| `/queue` | 1 | — | 0 | 2 | `/queue` | 1/0/0 |
| `/route` | 1 | — | 0 | 0 | `/route` | 1/0/0 |
| `/services/{group}/{service}` | 1 | — | 0 | 1 | `/services/tehpomosch/otogrev-avto` | 0/0/1 |
| `/terms` | 1 | — | 0 | 0 | `/terms` | 1/0/0 |
| `/testimonials` | 1 | — | 0 | 23 | `/testimonials` | 1/0/0 |
| `/toplivnye-karty` | 1 | — | 0 | 3 | `/toplivnye-karty` | 1/0/0 |

Таблица — снимок живого сайта на 2026-12-08. В v2 статьи блога переехали с `/blog/{slug}` на рубричный адрес, см. §6.

## 3. Каноническая форма слэша

**Каноническая форма — без трейлинг-слэша.** Проверено HEAD на 8 путях, обе формы:

| Путь без слэша | Форма со слэшем |
|---|---|
| `/tyumen/services` — 200 | 308 → /tyumen/services |
| `/tyumen/chat-voditeley` — 200 | 308 → /tyumen/chat-voditeley |
| `/tyumen/services/tehpomosch/prikurit-avto` — 200 | 308 → без слэша |
| `/route/m-8` — 200 | 301 → /route/m-8 |
| `/toplivnye-karty/lukoil` — 200 | 301 → /toplivnye-karty/lukoil |
| `/blog/trassy/a-113` — 200 | 301 → /blog/trassy/a-113 |
| `/blog` — 200 | 301 → /blog |
| `/tyumen` — 301 → / | 308 → /tyumen (цепочка: /tyumen → /) |

Выводы:

- Слэш-форма редиректит на форму без слэша: 301 на `/blog/`, `/route/`, `/toplivnye-karty/`, 308 на городских разделах — коды разные, нужен единый 301.
- `/tyumen` — 301 на `/`: это дубль главной, тогда как остальные городские хабы отдают 200. Страница города для Тюмени отдельно не нужна.
- 120 URL sitemap и 1756 URL Вебмастера уже хранятся без слэша, то есть в канонической форме; в выборке все они отвечают 200.
- Для рерайта: канонический вид — `https://za-rulem.org/<path>` без завершающего слэша, все варианты со слэшем — 301 на него.

## 4. 404 и 301

### 404 — 265 URL

| Шаблон | 404 | Комментарий |
|---|---|---|
| `/{city}/ceny-na-benzin/{brand}` | 216 | страницы бренда генерируются по данным о АЗС в городе; где бренда нет — 404, но URL уже в индексе |
| `/route/{road}/{from}-{to}` | 43 | шаблон есть в индексе, страницы нет ни одной — мёртвая ветка |
| `/ceny-na-benzin/{brand}` | 5 | корневые страницы бренда не сгенерированы |
| `/avtotovary/pokupka-avto/samye-krutye-tachki-v-mire.html` | 1 | старый .html-URL удалён |

Бренды в шаблоне `/{city}/ceny-na-benzin/{brand}` (200 / 404):

| Бренд | 200 | 404 |
|---|---|---|
| `bashneft` | 9 | 16 |
| `gazprom` | 7 | 30 |
| `gazpromneft` | 19 | 9 |
| `irbis` | 7 | 6 |
| `kondor` | 0 | 1 |
| `lukoil` | 0 | 65 |
| `n-1` | 1 | 1 |
| `opti` | 6 | 1 |
| `rosneft` | 50 | 48 |
| `signal` | 0 | 2 |
| `surgutneftegaz` | 3 | 1 |
| `tatneft` | 22 | 22 |
| `teboil` | 7 | 12 |
| `tpk` | 0 | 2 |

Бренды без единой живой страницы: `kondor` (1 URL), `lukoil` (65 URL), `signal` (2 URL), `tpk` (2 URL).

Остальные бренды — часть городов 404: страница генерируется только если бренд присутствует в данных о АЗС этого города.

### 301 — 7 проверенных

| URL | Куда |
|---|---|
| `/chat-voditeley` | `/chats` |
| `/services/tehpomosch/otogrev-avto` | `/tyumen/services/tehpomosch/otogrev-avto` |
| `/azov/about` | `/about` |
| `/bryansk/about` | `/about` |
| `/maykop/about` | `/about` |
| `/orenburg/about` | `/about` |
| `/tyumen/ceny-na-benzin/kondor` | `/ceny-na-benzin/kondor` |

- `/{city}/about/` — все 4 URL шаблона, каждый 301 на `/about`: городской шаблон `about` не нужен, это дубль корневой страницы.
- `/chat-voditeley` → `/chats`; `/services/tehpomosch/otogrev-avto` → `/tyumen/services/tehpomosch/otogrev-avto` (безгородской URL уводит в Тюмень).
- `/tyumen/ceny-na-benzin/kondor` → `/ceny-na-benzin/kondor`, а тот отдаёт 404: редирект ведёт в тупик, нужен 301 на живой бренд или `/tyumen/ceny-na-benzin`.

## 5. Что это значит для рерайта

- Обязательны к сохранению 1:1: городские хабы (293 + `tyumen`), `/{city}/ceny-na-benzin/`, `/{city}/services/…`, `/{city}/chat-voditeley/…`, `/{city}/drivers/`, `/{city}/ochered-na-azs/`, `/{city}/azs/{kind}/`, `/route/{road}/`, `/blog/trassy/{road}/`, `/toplivnye-karty/{brand}/`. Короткие `/blog/{slug}` статей — исключение: в v2 они отдают 301 на рубричный `/blog/{rubric}/{slug}` (§6).
- 265 URL из реестра сейчас 404 (показы за 14 дней: 1421, клики: 38): лучше либо сгенерировать страницу, либо отдать 301 на ближайшую живую, а не 404.
- `/route/{road}/{from}-{to}/` — 43 URL в индексе без страниц; решить: генерировать или 301 на `/route/{road}/`.
- Sitemap расширить на все города: сейчас 120 URL = только Тюмень, это ~7% сайта; форма URL в sitemap уже каноническая (без слэша).

## 6. Блог в v2: рубричные адреса

С 2026-12-09 (задача #47) статья блога открывается по `/blog/{rubric}/{slug}`, где `rubric` — слаг основной рубрики из CMS: `toplivo`, `road-help`, `akb`, `goroda`, `marketplace`. Старый короткий `/blog/{slug}` отдаёт один 301 на рубричный адрес без промежуточных переходов, query-строка сохраняется; пост без основной рубрики остаётся на `/blog/{slug}`. Canonical и sitemap содержат только новые адреса, старые `/blog/{slug}` опубликованных постов в карту не входят.

- `/blog/{rubric}` — индексируемый листинг рубрики с canonical на себя, `BreadcrumbList` и карточками постов; неизвестная рубрика — 404. На `/blog` есть переходы на все рубрики с листингом (`trassy` в навигацию не входит).
- Рубрика `trassy` — исключение: её посты живут на страницах трасс `/blog/trassy/{road}`, `slug` поста равен коду трассы. При разрешении `/blog/trassy/{x}` сайт сначала ищет трассу и только потом пост, поэтому страницы трасс сохраняются 1:1. Отдельного хаба `/blog/trassy` нет — 404; навигация идёт из `/blog` и со страниц трасс.
- Совпадение слага поста рубрики `trassy` со слагом трассы ловит `npm run check:cms` и завершается с ошибкой.

Адреса строят `routes.blogCategory` / `routes.blogCategoryPost` / `routes.blogRoad` и `TRASSY_ROUTE_SEGMENT` (`site/src/lib/routes.ts`); выбор адреса поста и резолв маршрутов — `blogPostPath` / `resolveBlogIndexTarget` / `resolveBlogPostTarget` (`site/src/lib/blog.ts`). Маршруты: `site/src/pages/blog/[slug].astro` (рубрика или 301), `site/src/pages/blog/[category]/[slug].astro` (статья), `site/src/pages/blog/trassy/[road].astro` (страница трассы, приоритетнее динамики).
