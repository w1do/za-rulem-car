import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import reactSsr from '@astrojs/react/server.js';
import MapSection from '../src/components/home/MapSection.astro';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import type { HomeSectionEntry } from '../src/lib/cms/collections';
import { makeCity, makeEntry } from './fixtures/cms';

/**
 * Секция карты: панель ближайших сервисов и карта в двух колонках на десктопе,
 * облачко-карточка «городов на карте» из разметки убрано — счётчик живёт в
 * панели. Под секцией по-прежнему пять крупнейших городов и поиск по остальным.
 */

const EXPLORER_CSS = fileURLToPath(
  new URL('../src/components/home/HomeMapExplorer.css', import.meta.url),
);

function mapSection(): HomeSectionEntry {
  return makeEntry('home-sections', 'map', { kind: 'map', sort: 3, is_published: true }, 'Помощь рядом');
}

function content(): SiteContent {
  return {
    ...emptySiteContent(),
    services: [makeEntry('services', 'prikurit-avto', { name: 'Прикурить авто', parent_slug: 'tehpomosch' })],
    partners: [
      makeEntry(
        'partners',
        'severny-veter',
        {
          name: 'Северный ветер',
          description: 'Техпомощь на трассе',
          discount: '−15%',
          cities: 'moscow, kazan',
          services: 'prikurit-avto',
          phone: '+7 978 000-00-00',
          sort: 1,
          is_published: true,
        },
        'Северный ветер',
      ),
      makeEntry(
        'partners',
        'evakuator-24',
        {
          name: 'Эвакуатор 24',
          discount: 'Скидка 10%',
          cities: 'moscow',
          sort: 2,
          is_published: true,
        },
        'Эвакуатор 24',
      ),
    ],
    cities: [
      makeCity('kazan', 'Казань', 1_308_660, { region_name: 'Татарстан', latitude: '55.7963', longitude: '49.1088' }),
      makeCity('moscow', 'Москва', 13_010_112, { region_name: 'Москва', latitude: '55.7558', longitude: '37.6173' }),
      makeCity('saint_petersburg', 'Санкт-Петербург', 5_601_911, { latitude: '59.9343', longitude: '30.3351' }),
      makeCity('novosibirsk', 'Новосибирск', 1_633_595, { latitude: '55.0084', longitude: '82.9357' }),
      makeCity('ekaterinburg', 'Екатеринбург', 1_536_565, { latitude: '56.8389', longitude: '60.6057' }),
      makeCity('tula', 'Тула', 461_752, { latitude: '54.1961', longitude: '37.6182' }),
    ],
  };
}

async function renderSection(): Promise<string> {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const container = await AstroContainer.create();
  container.addServerRenderer({ renderer: reactSsr });
  return container.renderToString(MapSection, {
    props: { section: mapSection(), content: content() },
  });
}

function mapPayload(html: string): readonly { name: string; region: string | null; href: string }[] {
  const match = /<script type="application\/json" data-map-data>([\s\S]*?)<\/script>/u.exec(html);
  expect(match).not.toBeNull();
  return JSON.parse(match?.[1] ?? '[]') as readonly { name: string; region: string | null; href: string }[];
}

describe('панель и карта секции', () => {
  it('сервер отдаёт панель с карточками сервисов сразу', async () => {
    const html = await renderSection();

    expect(html).toContain('map-explorer');
    expect(html).toContain('map-explorer__panel');
    expect(html).toContain('Поиск сервиса');
    expect(html).toContain('Северный ветер');
    expect(html).toContain('Эвакуатор 24');
  });

  it('счётчик городов стоит в панели, облачка поверх карты нет', async () => {
    const html = await renderSection();

    expect(html).toContain('Городов на карте');
    expect(html).toMatch(/class="map-panel__stats-value">6</u);
    expect(html).not.toContain('map__float');
    expect(html).not.toContain('map__card-value');
  });

  it('карточки идут сеткой по две в ряд, карточка держит скидку и кнопки', async () => {
    const html = await renderSection();
    const css = readFileSync(EXPLORER_CSS, 'utf8');

    expect(html).toContain('map-panel__grid');
    expect(html.match(/class="map-card"/gu) ?? []).toHaveLength(2);
    expect(html).toContain('−15%');
    expect(html).toContain('Скидка 10%');
    expect(html).toContain('Оставить заявку');
    expect(html).toContain('Обратиться в сервис');
    expect(html).toContain('Прикурить авто');
    expect(html).toContain('tel:+79780000000');
    expect(css).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
  });

  it('без темы карты карта не грузится на сервере — только плейсхолдер', async () => {
    const html = await renderSection();

    expect(html).toContain('home-map-frame__placeholder');
    expect(html).toContain('home-map-frame__pill">Карта городов · <!-- -->6');
    expect(html).not.toContain('leaflet-container');
  });
});

describe('список городов под картой', () => {
  it('без поиска рисует только пять крупнейших городов', async () => {
    const html = await renderSection();
    const list = /<ul class="map__list"[\s\S]*?<\/ul>/u.exec(html)?.[0] ?? '';
    const links = list.match(/class="map__link"/gu) ?? [];

    expect(links).toHaveLength(5);
    expect(list).toContain('Москва');
    expect(list).toContain('Санкт-Петербург');
    expect(list).toContain('Новосибирск');
    expect(list).toContain('Екатеринбург');
    expect(list).toContain('Казань');
    expect(list).not.toContain('Тула');
  });

  it('отдаёт весь список JSON-ом для поиска, без лишних полей', async () => {
    const payload = mapPayload(await renderSection());

    expect(payload).toHaveLength(6);
    expect(payload[0]).toEqual({ name: 'Москва', region: 'Москва', href: '/moscow' });
    expect(payload.some((city) => city.name === 'Тула')).toBe(true);
  });

  it('прячет поиск до скрипта и оставляет текстовую ссылку «Все города»', async () => {
    const html = await renderSection();

    expect(html).toMatch(/data-map-search-box[^>]*hidden/u);
    expect(html).toContain('type="search"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('href="/goroda"');
    expect(html).toContain('Все города');
    expect(html).toContain('map__all-link');
    expect(html).not.toContain('button--arrow');
  });
});
