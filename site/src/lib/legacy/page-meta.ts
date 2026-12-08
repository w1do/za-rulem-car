/**
 * Метатеги динамических разделов, перенесённых с живого сайта 1:1
 * (title/description/H1 живых страниц `/{city}/chat-voditeley`, `/{city}/azs/{kind}`,
 * `/{city}/ochered-na-azs`). Шаблоны держим рядом с их текстами, чтобы правка
 * одной страницы не задевала остальные.
 */
import type { City } from '@/lib/cms/types';
import { cityLabel } from '@/lib/cms/content';
import { readText } from '@/lib/cms/values';
import { inCity, ofCity } from './city-cases';
import type { AzsKindEntry, ChatFuelEntry } from './dictionaries';
import type { PageMeta } from '@/lib/page-seo';

const FUEL_RANGE = 'АИ-92, АИ-95, АИ-100, ДТ';

function districtLabel(city: City): string | null {
  const district = readText(city.federal_district);
  return district === null ? null : `${district} федеральный округ`;
}

export function chatCityPageMeta(city: City): PageMeta {
  const name = cityLabel(city);
  const region = readText(city.region_name);
  const district = districtLabel(city);
  const details = [region, district].filter((value): value is string => value !== null);
  return {
    // SEO города в CMS принадлежит городскому хабу, а не чату: шаблон берём целиком.
    title: `Чат водителей ${ofCity(name)}: цены на бензин и очереди на АЗС${region === null ? '' : ` — ${region}`}`,
    description: `Живой чат водителей ${ofCity(name)}${details.length === 0 ? '' : ` (${details.join(', ')})`}: где сейчас есть бензин и дизель, актуальные цены на топливо и очереди на АЗС в реальном времени.`,
    h1: `Чат водителей ${name}: обстановка на АЗС, цены и очереди`,
  };
}

export function chatFuelPageMeta(city: City, fuel: ChatFuelEntry): PageMeta {
  const name = cityLabel(city);
  return {
    title: `Чат водителей: где есть ${fuel.label} ${inCity(name)} сейчас`,
    description: `Узнайте, на каких АЗС ${inCity(name)} сейчас есть ${fuel.label}. Живой чат водителей: актуальные цены, очереди на заправках и наличие топлива в реальном времени.`,
    h1: `Чат водителей ${ofCity(name)}: наличие ${fuel.label} на АЗС и очереди`,
  };
}

export function azsKindPageMeta(city: City, kind: AzsKindEntry): PageMeta {
  const name = cityLabel(city);
  return {
    title: `Где ${kind.titleWord} бензин ${inCity(name)}: АЗС ${FUEL_RANGE}`,
    description: `Сравните самые ${kind.comparative} заправки ${inCity(name)}: адреса АЗС, цены ${FUEL_RANGE}, изменение за последний получасовой снимок.`,
    h1: `${kind.h1} ${inCity(name)}`,
  };
}

/** Рейтинги АЗС живой сайт держит в noindex: цифры меняются каждые полчаса. */
export const AZS_KIND_ROBOTS = 'noindex, follow';

export function queueCityPageMeta(city: City): PageMeta {
  const name = cityLabel(city);
  return {
    title: `Очереди на АЗС ${inCity(name)} сейчас — где заправиться без очереди`,
    description: `Смотрите, на каких заправках ${ofCity(name)} сейчас нет очереди, где она небольшая, а какие АЗС лучше объехать. Адреса, цены и время обновления данных.`,
    h1: `Очереди на АЗС ${inCity(name)} сейчас`,
  };
}
