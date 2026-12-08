#!/usr/bin/env python3
"""Сборка docs/seo/semantic-core.csv.

Источники:
  * research-panel (проект 2, прогоны 248-266) — таблица PANEL ниже, объёмы как отдал MCP;
  * docs/seo/webmaster-queries.csv — показы/клики/позиция/URL из Яндекс Вебмастера;
  * docs/seo/metrika-phrases.csv — визиты из Яндекс Метрики;
  * docs/seo/inventory.md + docs/seo/url-registry.csv — существующие URL-шаблоны.

Метод:
  0. Канонический URL — без завершающего слэша, исключение только корень `/`
     (проверено HEAD-запросами, docs/seo/url-patterns.md, раздел «Каноническая форма слэша»);
     шаблоны CLUSTERS записаны сразу в этой форме, url_for дополнительно срезает слэш.
  1. Ключ нормализуется: нижний регистр, ё -> е, пунктуация -> пробел.
  2. Мусор и чужие бренды отбрасываются (DROP_PHRASES / DROP_TOKENS / города вне РФ).
  3. Ключ привязывается к кластеру правилами RULES (порядок важен).
  4. Объём: research-panel; если ключа в панели нет — ячейка пустая (не выдумываем).
  5. Широкие головные запросы (BROAD_VOLUME и больше) попадают в файл, но не в сумму спроса кластера.

Запуск: uv run --with pandas python docs/seo/build_semantic_core.py
"""
import json
import re
from pathlib import Path

import pandas as pd

BASE = Path(__file__).parent
OUT = BASE / "semantic-core.csv"
STATS = Path("/tmp/semantic-stats.json")

# --- спрос из research-panel: keyword -> (volume, run_id) -------------------------------------------------
PANEL = {
    # 248 «техпомощь»
    "техпомощь": (6861, 248),
    "техпомощь на дороге": (2328, 248),
    "техпомощь на дороге домодедово": (90, 248),
    "техпомощь на дороге новосибирск": (70, 248),
    "техпомощь на дороге балашиха": (50, 248),
    "техпомощь на дороге белгород": (40, 248),
    "техпомощь на дороге люберцы": (40, 248),
    "техпомощь на дороге анапа": (30, 248),
    "техпомощь на дороге артем": (30, 248),
    "техпомощь на дороге казань": (30, 248),
    "техпомощь на дороге калининград": (30, 248),
    "техпомощь на дороге одинцово": (30, 248),
    "техпомощь на дороге ростов": (30, 248),
    "техпомощь на дорогах": (20, 248),
    "техпомощь на дороге екатеринбург": (20, 248),
    "техпомощь на дороге м4 дон": (20, 248),
    "техпомощь на дороге химки": (20, 248),
    "техпомощь в дороге": (10, 248),
    "техпомощь на дороге недорого": (10, 248),
    "техпомощь на дороге пермь": (10, 248),
    "техпомощь на дороге челябинск": (70, 248),
    "техпомощь на дороге оренбург": (50, 248),
    "техпомощь на дороге уссурийск": (50, 248),
    "техпомощь на дороге тверь": (20, 248),
    "техпомощь на дороге волгоград": (10, 248),
    "техпомощь на дороге ижевск": (10, 248),
    "техпомощь на дороге иркутск": (10, 248),
    "техпомощь на дороге королев": (10, 248),
    "техпомощь на дороге краснодар": (10, 248),
    "техпомощь на дороге липецк": (10, 248),
    "техпомощь на дороге нижний новгород": (10, 248),
    "техпомощь на дороге омск": (10, 248),
    "техпомощь на дороге саратов": (10, 248),
    "техпомощь на дороге томск": (10, 248),
    "техпомощь на дороге тюмень": (10, 248),
    "техпомощь на дороге уфа": (10, 248),
    "техпомощь на дороге ярославль": (10, 248),
    "техпомощь уфа": (70, 248),
    "техпомощь иркутск": (50, 248),
    "техпомощь балашиха": (20, 248),
    "техпомощь на трассе м4": (20, 248),
    "техпомощь владивосток": (10, 248),
    "техпомощь ижевск": (10, 248),
    "техпомощь казань": (10, 248),
    "техпомощь краснодар": (10, 248),
    "техпомощь нижний новгород": (10, 248),
    "техпомощь самара": (10, 248),
    "техпомощь тюмень": (10, 248),
    "техпомощь челябинск": (10, 248),
    "техпомощь на дороге спб": (110, 248),
    "техпомощь на дороге в спб": (90, 248),
    "техпомощь на дорогах спб прикурить": (10, 248),
    "техпомощь на дороге владивосток": (110, 248),
    "техпомощь на дорогах владивосток": (20, 248),
    "техпомощь грузовым автомобилям": (70, 248),
    "техпомощь для грузовых автомобилей": (40, 248),
    "техпомощь в москве": (70, 248),
    "грузовая техпомощь москва": (30, 248),
    "техпомощь москва": (10, 248),
    "техпомощь замена аккумулятора": (70, 248),
    "техпомощь зарядка аккумулятора": (30, 248),
    "техпомощь прикурить аккумулятор": (10, 248),
    # 258 «доставка бензина»
    "доставка бензина": (62125, 258),
    "купить бензин с доставкой": (29762, 265),
    "доставка бензина в москве": (7848, 258),
    "доставка бензина на дом": (6650, 258),
    "доставка бензина до машины": (5486, 258),
    "привезти бензин": (56477, 258),
    "поставка бензина": (53302, 259),
    "продажа бензина": (39611, 258),
    "доставка топлива": (11696, 258),
    "бензин сегодня": (1419957, 258),
    "бензин на заправках": (1193181, 258),
    "бензин 95": (1128138, 258),
    "купить бензин": (1663357, 259),
    "литр бензина": (771165, 258),
    "бензин в москве": (721793, 258),
    "бензин 92": (632032, 258),
    "лукойл бензин": (378663, 258),
    "бензин онлайн": (313975, 258),
    # 259 «подвоз бензина»
    "подвоз бензина": (7805, 259),
    "подвоз бензина до машины": (720, 259),
    "подвоз бензина до машины москва": (104, 259),
    "продам бензин": (138079, 259),
    "бензин оптом": (20580, 259),
    "бензин опт": (20578, 259),
    "покупка бензина": (14400, 259),
    "бензин": (27041618, 259),
    "подвоз топлива": (4546, 259),
    "сколько бензина в бензовозе": (63027, 259),
    # 260 «помощь на дороге»
    "помощь на дороге": (40113, 260),
    "помощь на дороге бензин": (1301, 260),
    "тех помощь на дороге": (788, 260),
    "карта помощи на дорогах": (1987, 260),
    "автопомощь на дороге": (689, 260),
    "техпомощь на дороге помощь": (2796, 260),
    "помощь на дорогах спб": (1265, 260),
    # 261 «прикурить авто»
    "прикурить авто": (6700, 261),
    "как правильно прикуривать автомобиль": (31344, 261),
    "как прикурить автомобиль от аккумулятора": (15374, 261),
    "как прикурить автомобиль от аккумулятора правильно": (13185, 261),
    "прикурить авто москва": (480, 261),
    "как прикурить авто": (1900, 261),
    "прикурить": (298149, 261),
    "прикурить авто одинцово": (40, 261),
    # 262 «вызов автомастера»
    "авто мастер на выезд": (50, 262),
    "выездной шиномонтаж": (21312, 264),
    "вскрытие авто": (14800, 262),
    # 263 «автоэлектрик»
    "ремонт авто": (121346, 263),
    "диагностика авто": (40624, 263),
    "автоэлектрик с выездом": (10429, 263),
    "авто сервис": (48555, 263),
    "автоэлектрик москва": (3241, 263),
    # 265 «купить бензин»
    "где купить бензин": (284694, 265),
    "где можно купить бензин": (72614, 265),
    "купить бензин 95": (102690, 265),
}

# Прогоны 264 «сто выезд» и 266 «автомастер» ушли не в тему (нотариат, ГБО) — см. отчёт.

# --- фильтры ------------------------------------------------------------------------------------------------
DROP_TOKENS = {
    "фильм", "фильмы", "порно", "скачать", "смотреть", "онлайн видео", "вакансии", "вакансия",
    "визитка", "визитки", "своими руками", "бесплатно", "авито", "2гис", "2gis", "яндекс", "ютуб",
    "инстаграм", "госуслуги", "погода", "реферат", "wiki", "википедия", "мчс", "штраф", "штрафстоянка",
    "права", "осаго", "каско", "нотариус", "доверенность", "завещание", "гбо", "метан", "пропан",
    "запчасти", "автосервис рядом", "кузовной", "мойка", "шины купить", "диски",
    "ремонт авто", "авто сервис", "автосервис", "диагностика авто", "мойка авто",
    "отзывы", "на карте", "официальный сайт", "личный кабинет", "вход", "вконтакте",
    "улица", "проспект", "шоссе", "переулок", "д ", "км ", "лимит",
}
DROP_PHRASES = {
    "техпомощь триколор", "ангел техпомощь", "техпомощь мтс", "техпомощь билайн", "техпомощь макс",
    "техпомощь мем", "ангел служба техпомощи", "помощь на дороге лада", "лада помощь на дороге",
    "техпомощь спас санкт петербург", "вызвать эвакуатор", "эвакуатор", "эвакуация",
}
FOREIGN_CITIES = {
    "киеве", "киев", "одессе", "одесса", "минск", "минске", "польше", "польша", "алматы", "астана",
    "речица", "гомель", "бишкек", "ташкент", "душанбе", "ереван", "баку", "тирасполь", "приднестровье",
}
BROAD_VOLUME = 100000

# --- кластеры -----------------------------------------------------------------------------------------------
# id: (page_role, url_template, parent_hub, intent)
CLUSTERS = {
    "home": ("hub", "/", "-", "navigational"),
    "hub-city": ("hub", "/{city}", "home", "mixed"),
    "hub-services": ("hub", "/{city}/services", "hub-city", "commercial"),
    "hub-tehpomosch": ("hub", "/{city}/services/tehpomosch", "hub-services", "commercial"),
    "hub-toplivo": ("hub", "/{city}/services/toplivo", "hub-services", "commercial"),
    "hub-ceny": ("hub", "/{city}/ceny-na-benzin", "hub-city", "informational"),
    "hub-ceny-root": ("hub", "/ceny-na-benzin", "home", "informational"),
    "hub-chat": ("hub", "/{city}/chat-voditeley", "hub-city", "informational"),
    "hub-karty": ("hub", "/toplivnye-karty", "home", "commercial"),
    "hub-blog": ("hub", "/blog", "home", "informational"),
    "hub-trassy": ("hub", "/route", "home", "commercial"),
    "hub-partners": ("hub", "/partners", "home", "commercial"),
    "hub-drivers": ("hub", "/drivers", "home", "commercial"),
    "hub-azs": ("hub", "/azs", "home", "informational"),
    "hub-cities": ("hub", "/goroda", "home", "navigational"),
    "hub-queue": ("hub", "/queue", "home", "informational"),
    "hub-ochered-city": ("satellite", "/{city}/ochered-na-azs", "hub-queue", "informational"),
    "hub-azs-city": ("satellite", "/{city}/azs", "hub-ceny", "informational"),
    "hub-faq": ("hub", "/voprosy", "home", "informational"),
    # услуги техпомощи (услуга x город)
    "svc-prikurit-avto": ("satellite", "/{city}/services/tehpomosch/prikurit-avto", "hub-tehpomosch", "commercial"),
    "svc-otogrev-avto": ("satellite", "/{city}/services/tehpomosch/otogrev-avto", "hub-tehpomosch", "commercial"),
    "svc-zamena-akkumulyatora": ("satellite", "/{city}/services/tehpomosch/zamena-akkumulyatora", "hub-tehpomosch", "commercial"),
    "svc-vytaschit-lebedkoy": ("satellite", "/{city}/services/tehpomosch/vytaschit-iz-gryazi-lebedkoy", "hub-tehpomosch", "commercial"),
    "svc-podvoz-topliva": ("satellite", "/{city}/services/tehpomosch/podvoz-topliva", "hub-tehpomosch", "commercial"),
    "svc-avtoelektrik": ("satellite", "/{city}/services/tehpomosch/avtoelektrik", "hub-tehpomosch", "commercial"),
    "svc-vyezdnoy-master": ("satellite", "/{city}/services/tehpomosch/vyezdnoy-master", "hub-tehpomosch", "commercial"),
    "svc-vyezdnoy-shinomontazh": ("satellite", "/{city}/services/tehpomosch/vyezdnoy-shinomontazh", "hub-tehpomosch", "commercial"),
    # доставка топлива
    "svc-toplivo-podvoz-benzina": ("satellite", "/{city}/services/toplivo/podvoz-benzina", "hub-toplivo", "commercial"),
    "svc-toplivo-podvoz-dizelya": ("satellite", "/{city}/services/toplivo/podvoz-dizelya", "hub-toplivo", "commercial"),
    # прочее
    "chat-fuel": ("satellite", "/{city}/chat-voditeley/{fuel}", "hub-chat", "informational"),
    "ceny-fuel": ("satellite", "/{city}/ceny-na-benzin/{fuel}", "hub-ceny", "informational"),
    "ceny-brand": ("satellite", "/{city}/ceny-na-benzin/{brand}", "hub-ceny", "informational"),
    "card-brand": ("satellite", "/toplivnye-karty/{brand}", "hub-karty", "commercial"),
    "road": ("satellite", "/route/{road}", "hub-trassy", "commercial"),
    "road-blog": ("satellite", "/blog/trassy/{road}", "hub-blog", "informational"),
    "article": ("article", "/blog/{slug}", "hub-blog", "informational"),
    # статьи блога (существующие и новые slug из ARTICLE_RULES)
    **{f"blog-{sl}": ("article", f"/blog/{sl}", "hub-blog", "informational") for sl in (
        "kak-pravilno-prikurit-avtomobil", "kak-vybrat-akkumulyator", "pochemu-ne-zavoditsya-avto-v-moroz",
        "gde-nayti-benzin-ocheredi-2026", "deficit-topliva-sochi-chto-delat",
        "dostavka-benzina-gde-nayti-toplivo", "skolko-benzina-v-benzovoze", "kak-sekonomit-benzin",
        "gde-benzin-tyumen-chat-voditeley", "chto-delat-esli-avto-slomalos-v-doroge")},
    "faq-dostavka-topliva": ("faq", "/voprosy/dostavka-topliva", "hub-faq", "informational"),
    "faq-tehpomosch": ("faq", "/voprosy/tehpomosch-na-doroge", "hub-faq", "informational"),
    "faq-ceny-na-benzin": ("faq", "/voprosy/ceny-na-benzin", "hub-faq", "informational"),
    "faq-ochered": ("faq", "/voprosy/ocheredi-na-azs", "hub-faq", "informational"),
}

FUEL_RE = re.compile(r"\b(аи\s?92|аи\s?95|аи\s?100|92|95|100|дт|дизел\w*|солярк\w*|бензин\w*|топлив\w*)\b")
BRANDS = {
    "лукойл": "lukoil", "lukoil": "lukoil", "газпромнефть": "gazpromneft", "газпром": "gazprom",
    "роснефть": "rosneft", "татнефть": "tatneft", "башнефть": "bashneft", "тебойл": "teboil",
    "ирбис": "irbis", "опти": "opti", "сигнал": "signal", "кондор": "kondor",
    "газойл": "gazoil", "газойл": "gazoil", "н-1": "n-1", "тпк": "tpk",
    "сургутнефтегаз": "surgutneftegaz",
}
ROAD_RE = re.compile(r"\b(м|а|р)\s?[- ]?\s?(\d{1,3})\b")
ROAD_LATIN = {"м": "m", "а": "a", "р": "r"}
FUEL_SLUG = {"92": "ai92", "аи92": "ai92", "аи 92": "ai92", "95": "ai95", "аи95": "ai95", "аи 95": "ai95",
             "100": "ai100", "аи100": "ai100", "аи 100": "ai100", "дт": "dt",
             "дизель": "dt", "дизельное": "dt", "солярка": "dt"}

ARTICLE_MAP = {
    "прикур": ("kak-pravilno-prikurit-avtomobil", "существующая статья"),
    "аккумулятор": ("kak-vybrat-akkumulyator", "существующая статья"),
    "завод": ("pochemu-ne-zavoditsya-avto-v-moroz", "существующая статья"),
    "отогрев": ("pochemu-ne-zavoditsya-avto-v-moroz", "существующая статья"),
    "очеред": ("gde-nayti-benzin-ocheredi-2026", "существующая статья"),
    "дефицит": ("deficit-topliva-sochi-chto-delat", "существующая статья"),
    "чат": ("gde-benzin-tyumen-chat-voditeley", "существующая статья"),
    "доставк": ("dostavka-benzina-gde-nayti-toplivo", "существующая статья"),
}


def norm(q: str) -> str:
    s = str(q).lower().replace("ё", "е")
    s = re.sub(r"[^a-zа-я0-9\s\-]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def load_cities():
    """slug -> русское название города, из таблицы городов в inventory.md."""
    txt = (BASE / "inventory.md").read_text()
    rows = re.findall(r"^\| `([a-z0-9\-]+)` \| (.+?) \|$", txt, re.M)
    skip = {"otogrev-avto", "prikurit-avto", "zamena-akkumulyatora", "podvoz-benzina", "podvoz-dizelya"}
    names = {}
    for slug, raw in rows:
        if slug in skip:
            continue
        n = raw.strip()
        n = re.sub(r"\s+Республика.*$", "", n)
        n = re.sub(r"\s+[А-ЯЁ][А-ЯЁа-яё\-]+(?:ая|ой|ий)\s+(?:автономн\w+\s+)?(?:область|край|округ).*$", "", n)
        n = re.sub(r"\s+город\s+.*$", "", n)
        while len(n.split()) > 1 and re.search(r"(ая|ой|ий|ых|ое|яя|ее)$", n.split()[-1]) and (
                "-" not in n.split()[-1] or len(n.split()[-1]) > 10):
            n = " ".join(n.split()[:-1])
        names[slug] = n.strip()
    return {sl: n.lower().replace("ё", "е") for sl, n in names.items()}


CITIES = load_cities()
ALIASES = {"спб": "saint-petersburg", "питер": "saint-petersburg", "мск": "moscow",
           "екб": "ekaterinburg", "ростов": "rostov-on-don", "нн": "nizhny-novgorod"}


def _stem(name: str) -> str:
    """Основа слова для поиска с падежными окончаниями."""
    if "-" in name:
        name = name.split("-")[0]
    else:
        name = name.split(" ")[-1]
    return re.sub(r"[аяоеиыуюьй]$", "", name)


CITY_STEMS = {slug: _stem(name) for slug, name in CITIES.items()}


def detect_city(k: str):
    best = None
    for slug, stem in CITY_STEMS.items():
        if len(stem) < 3:
            continue
        if re.search(rf"(?<![a-zа-я]){re.escape(stem)}[а-я]{{0,3}}(?![a-zа-я])", k):
            if best is None or len(stem) > len(CITY_STEMS[best]):
                best = slug
    for a, slug in ALIASES.items():
        if re.search(rf"(?<![a-zа-я]){a}(?![a-zа-я])", k) and best is None:
            best = slug
    return best


def url_for(cluster: str, city, extra=None) -> str:
    role, tpl, _, _ = CLUSTERS[cluster]
    url = tpl
    if "{city}" in url:
        url = url.replace("{city}", city or "tyumen")
    if "{slug}" in url:
        url = url.replace("{slug}", extra or "slug")
    if "{road}" in url:
        url = url.replace("{road}", extra or "road")
    if "{brand}" in url:
        url = url.replace("{brand}", extra or "brand")
    if "{fuel}" in url:
        url = url.replace("{fuel}", extra or "fuel")
    return url.rstrip("/") or "/"


ARTICLE_RULES = [
    (("прикур", "прикурив"), "kak-pravilno-prikurit-avtomobil"),
    (("аккумулятор", "акб"), "kak-vybrat-akkumulyator"),
    (("отогрев", "замерз", "мороз", "не заводится", "не заводит"), "pochemu-ne-zavoditsya-avto-v-moroz"),
    (("очеред",), "gde-nayti-benzin-ocheredi-2026"),
    (("дефицит",), "deficit-topliva-sochi-chto-delat"),
    (("доставк", "привез", "подвоз"), "dostavka-benzina-gde-nayti-toplivo"),
    (("бензовоз",), "skolko-benzina-v-benzovoze"),
    (("сэкономить", "экономн", "расход"), "kak-sekonomit-benzin"),
    (("чат",), "gde-benzin-tyumen-chat-voditeley"),
    (("ремонт", "поломк", "сломал", "заглох", "невозможно завести"), "chto-delat-esli-avto-slomalos-v-doroge"),
]

def classify(k: str, city, extra_meta):
    """cluster_id, extra (slug/road/brand/fuel). Порядок правил важен."""
    fuel = FUEL_RE.search(k)
    fuel_slug = FUEL_SLUG.get(fuel.group(1).replace(" ", ""), fuel.group(1).replace(" ", "")) if fuel else None
    brand = next((sl for n, sl in BRANDS.items() if n in k), None)
    road = ROAD_RE.search(k)
    prices = any(w in k for w in ("цен", "стоимость", "сколько стоит", "почем"))
    is_fuel = bool(fuel) or "бензин" in k or "топлив" in k

    # 1. чаты водителей
    if any(w in k for w in ("чат", "подслушано", "авточат", "авто чат")):
        return ("chat-fuel", fuel_slug) if fuel_slug in ("ai92", "ai95", "ai100", "dt") else ("hub-chat", None)

    # 2. топливные карты
    if "топливн" in k and "карт" in k:
        return ("card-brand", brand) if brand else ("hub-karty", None)
    if ("карта" in k or "карты" in k) and not is_fuel:
        return ("card-brand", brand) if brand else ("hub-karty", None)
    if "карта помощи" in k:
        return ("faq-tehpomosch", None)

    # 3. трассы
    if road and ("трасс" in k or "дорог" in k or is_fuel or "помощ" in k):
        return ("road", f"{ROAD_LATIN[road.group(1).lower()]}-{road.group(2)}")
    if "трасс" in k:
        return ("hub-trassy", None)

    # 4. вопросы про заказ и доставку -> FAQ
    if any(w in k for w in ("можно ли", "как заказать", "где заказать", "куда позвонить", "куда обратиться",
                            "как вызвать", "как получить", "есть ли", "нужно ли")):
        if is_fuel or "заправ" in k:
            return ("faq-dostavka-topliva", None)
        if "очеред" in k or "азс" in k:
            return ("faq-ochered", None)
        if prices:
            return ("faq-ceny-na-benzin", None)
        return ("faq-tehpomosch", None)

    # 5. информационные статьи
    if any(k.startswith(w) for w in ("как ", "почему ", "какой ", "какие ", "чем ", "зачем ", "сколько ")):
        if prices and (is_fuel or "заправ" in k):
            return ceny_cluster(fuel_slug, brand)
        for tokens, slug in ARTICLE_RULES:
            if any(t in k for t in tokens):
                return (f"blog-{slug}", None)
        return ("hub-blog", None)

    # 6. цены на топливо
    if prices and (is_fuel or "азс" in k or "заправк" in k):
        return ceny_cluster(fuel_slug, brand)
    if prices and not city:
        return ("hub-ceny-root", None)

    # 7. очереди на АЗС
    if "очеред" in k:
        return ("hub-ochered-city", None) if city else ("hub-queue", None)

    # 8. АЗС и заправки
    if any(w in k for w in ("азс", "заправк", "заправит", "заправщик")):
        if any(w in k for w in ("выезд", "на дом", "доставк", "привез", "подвоз")):
            return ("svc-toplivo-podvoz-benzina", None)
        return ("hub-azs-city", None)

    # 8б. бренд АЗС + топливо -> цены по бренду
    if brand and (is_fuel or "азс" in k or prices):
        return ("ceny-brand", brand)

    # 9. доставка и подвоз топлива
    if any(w in k for w in ("доставк", "привез", "подвоз", "на дом", "до машины")):
        if "дизел" in k or "дт" in k or fuel_slug == "dt":
            return ("svc-toplivo-podvoz-dizelya", None)
        if is_fuel:
            return ("svc-toplivo-podvoz-benzina", None)
    if is_fuel:
        return ("hub-toplivo", None)

    # 10. услуги техпомощи
    if any(w in k for w in ("прикур", "подкур", "запуст", "завести", "прикурив")):
        return ("svc-prikurit-avto", None)
    if any(w in k for w in ("отогрев", "прогрев", "отогрет", "замерз", "мороз")):
        return ("svc-otogrev-avto", None)
    if "аккумулятор" in k or "акб" in k:
        return ("svc-zamena-akkumulyatora", None)
    if any(w in k for w in ("лебедк", "вытащить", "вытаскива", "застрял", "гряз", "букс", "кювет")):
        return ("svc-vytaschit-lebedkoy", None)
    if "автоэлектрик" in k or "электрик" in k:
        return ("svc-avtoelektrik", None)
    if "шиномонтаж" in k or "колес" in k or "подкачать" in k or "пробил" in k:
        return ("svc-vyezdnoy-shinomontazh", None)
    if any(w in k for w in ("автомастер", "авто мастер", "выездной мастер", "вскрыт", "открыть авто", "мастер")):
        return ("svc-vyezdnoy-master", None)
    if any(w in k for w in ("техпомощ", "тех помощь", "помощь на дорог", "автопомощ", "авто помощ", "техническ")):
        return ("hub-tehpomosch", None)
    if any(w in k for w in ("партнер", "партнёр", "скидк")):
        return ("hub-partners", None)
    if any(w in k for w in ("водител", "исполнител", "заявк", "заказ")):
        return ("hub-drivers", None)
    if any(w in k for w in ("услуг", "сервис")):
        return ("hub-services", None)

    if city:
        return ("hub-city", None)
    return ("home", None)


def ceny_cluster(fuel_slug, brand):
    if brand:
        return ("ceny-brand", brand)
    if fuel_slug in ("ai92", "ai95", "ai100", "dt"):
        return ("ceny-fuel", fuel_slug)
    return ("hub-ceny", None)


def main():
    wm = pd.read_csv(BASE / "webmaster-queries.csv")
    mt = pd.read_csv(BASE / "metrika-phrases.csv")

    wm["nk"] = wm["query"].map(norm)
    mt["nk"] = mt["query"].map(norm)

    # агрегируем Вебмастер по нормализованному ключу
    def agg_wm(g):
        i = g["impressions"].idxmax()
        return pd.Series({
            "clicks": g["clicks"].sum(),
            "impressions": g["impressions"].sum(),
            "avg_position": round((g["avg_position"] * g["impressions"]).sum() / max(g["impressions"].sum(), 1), 2),
            "current_url": g.loc[i, "url"],
        })

    wma = wm.groupby("nk").apply(agg_wm, include_groups=False).reset_index()
    mta = mt.groupby("nk")["visits"].sum().reset_index()

    def keep(k: str) -> bool:
        if len(k) < 8 or len(k) > 90:
            return False
        if k in DROP_PHRASES:
            return False
        if any(t in k for t in DROP_TOKENS):
            return False
        if any(c in k.split() for c in FOREIGN_CITIES):
            return False
        return True

    rows = {}
    # 1. research-panel
    for kw, (vol, run) in PANEL.items():
        k = norm(kw)
        rows[k] = {"keyword": k, "volume": vol, "source": f"research-panel:{run}", "dis": kw}
    # 2. Вебмастер: клики или заметные показы
    for r in wma.itertuples():
        k = r.nk
        if k in rows or not keep(k):
            continue
        if r.clicks >= 1 or r.impressions >= 15:
            rows[k] = {"keyword": k, "volume": None, "source": "webmaster", "dis": k}
            rows[k]["wm"] = r
    # 3. Метрика: визиты
    for r in mta.itertuples():
        k = r.nk
        if k in rows or not keep(k):
            continue
        if r.visits >= 3:
            rows[k] = {"keyword": k, "volume": None, "source": "metrika", "dis": k}

    out = []
    for k, rec in rows.items():
        if not keep(k):
            continue
        city = detect_city(k)
        cluster, extra = classify(k, city, re.sub(r"[^a-zа-я0-9\-]+", "-", k)[:40].strip("-"))
        w = rec.get("wm")
        wm_rec = wma[wma["nk"] == k]
        wm_clicks = int(wm_rec["clicks"].iloc[0]) if len(wm_rec) else ""
        wm_imp = int(wm_rec["impressions"].iloc[0]) if len(wm_rec) else ""
        wm_pos = wm_rec["avg_position"].iloc[0] if len(wm_rec) else ""
        cur_url = wm_rec["current_url"].iloc[0] if len(wm_rec) else ""
        out.append({
            "keyword": rec["dis"] if rec["source"].startswith("research-panel") else k,
            "volume": rec["volume"] if rec["volume"] is not None else "",
            "intent": CLUSTERS[cluster][3],
            "source": rec["source"],
            "webmaster_clicks": wm_clicks,
            "webmaster_impressions": wm_imp,
            "avg_position": wm_pos,
            "current_url": cur_url,
            "cluster_id": cluster,
            "page_role": CLUSTERS[cluster][0],
            "target_url": url_for(cluster, city, extra),
            "_city": city or "",
        })

    df = pd.DataFrame(out)
    df = df.sort_values(["page_role", "cluster_id", "keyword"]).reset_index(drop=True)
    df = df[["keyword", "volume", "intent", "source", "webmaster_clicks", "webmaster_impressions",
             "avg_position", "current_url", "cluster_id", "page_role", "target_url"]]
    df.to_csv(OUT, index=False, encoding="utf-8")

    # статистика для документов
    stat = {"rows": len(df), "by_role": df["page_role"].value_counts().to_dict(),
            "clusters": df["cluster_id"].nunique(), "sources": df["source"].value_counts().to_dict()}
    cl = []
    for cid, g in df.groupby("cluster_id"):
        core = g[pd.to_numeric(g["volume"], errors="coerce").fillna(0).le(BROAD_VOLUME)]["volume"]
        vol_sum = int(pd.to_numeric(core, errors="coerce").fillna(0).sum())
        role, tpl, parent, intent = CLUSTERS[cid]
        cl.append({"cluster_id": cid, "page_role": role, "template": tpl, "parent": parent, "intent": intent,
                   "keywords": len(g), "demand": vol_sum,
                   "clicks": int(pd.to_numeric(g["webmaster_clicks"], errors="coerce").fillna(0).sum()),
                   "impressions": int(pd.to_numeric(g["webmaster_impressions"], errors="coerce").fillna(0).sum()),
                   "top": g.assign(_v=pd.to_numeric(g["volume"], errors="coerce")).sort_values("_v", ascending=False)["keyword"].head(4).tolist()})
    stat["cluster_list"] = sorted(cl, key=lambda x: (-x["demand"], -x["impressions"]))
    STATS.write_text(json.dumps(stat, ensure_ascii=False, indent=1))
    print(json.dumps({k: v for k, v in stat.items() if k != "cluster_list"}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
