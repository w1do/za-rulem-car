import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { resetCmsClient } from '../src/lib/cms';
import ServicesHubPage from '../src/pages/[city]/services/index.astro';
import ServiceGroupPage from '../src/pages/[city]/services/[group]/index.astro';
import { formatRublesPrefix } from '../src/lib/format';
import { json, renderPage, routeFetch } from './helpers/api-page';
import type { PageFetch } from './helpers/api-page';
import { makeEntry } from './fixtures/cms';

/**
 * Хаб «Все услуги города» и страница ветки показывают услуги теми же карточками,
 * что секция на главной: общий `ServiceGrid` + `ServiceCard`, сетка 4/2/1,
 * пилюля-тег ветки, цена из записи «услуга × город» и ссылки на «услуга × город».
 * Тест держит переиспользование компонента: своей копии разметки у страниц нет.
 */
const CITY = {
  id: 1,
  name: 'Екатеринбург',
  slug: 'ekaterinburg',
  region_name: 'Свердловская область',
  federal_district: 'Уральский',
  population: 1_544_376,
  latitude: '56.8389',
  longitude: '60.6057',
  path: null,
  url: null,
  seo: null,
} as const;

const SERVICES_DIR = fileURLToPath(new URL('../src/components/services/', import.meta.url));

const SERVICES = [
  makeEntry(
    'services',
    'tehpomosch',
    { name: 'Техпомощь на дороге', short_name: 'Техпомощь', parent_slug: null },
    'Техпомощь на дороге',
  ),
  makeEntry(
    'services',
    'prikurit-avto',
    {
      name: 'Прикурить авто',
      short_name: 'Прикурить',
      parent_slug: 'tehpomosch',
      description: 'Запуск двигателя от внешнего источника',
      price_from: 150_000,
    },
    'Прикурить авто',
  ),
  makeEntry(
    'services',
    'otogrev-avto',
    { name: 'Отогрев авто', short_name: 'Отогрев', parent_slug: 'tehpomosch', description: 'Прогрев двигателя' },
    'Отогрев авто',
  ),
  makeEntry(
    'services',
    'toplivo',
    { name: 'Доставка топлива', short_name: 'Топливо', parent_slug: null },
    'Доставка топлива',
  ),
  makeEntry(
    'services',
    'podvoz-benzina',
    { name: 'Подвоз бензина', short_name: 'Бензин', parent_slug: 'toplivo', description: 'Канистры с бензином' },
    'Подвоз бензина',
  ),
] as const;

/** Записи «услуга × город»: своя цена и интро на город, как в CMS. */
const SERVICE_CITY = [
  makeEntry(
    'service-city',
    'ekaterinburg-prikurit-avto',
    { service: 'prikurit-avto', city: 'ekaterinburg', intro: 'Прикурим на месте стоянки', price_from: 180_000 },
    'Прикурить авто в Екатеринбурге',
  ),
  makeEntry(
    'service-city',
    'ekaterinburg-podvoz-benzina',
    { service: 'podvoz-benzina', city: 'ekaterinburg', intro: 'Привезём бензин на трассу' },
    'Подвоз бензина в Екатеринбурге',
  ),
] as const;

function cms(serviceCity: readonly unknown[] = SERVICE_CITY): PageFetch {
  return routeFetch({
    '/api/v1/content/cities': () => json({ data: [CITY], meta: { last_page: 1 } }),
    '/api/v1/content/collections/services/entries': () =>
      json({ data: SERVICES, meta: { last_page: 1, current_page: 1, total: SERVICES.length } }),
    '/api/v1/content/collections/service-city/entries': () =>
      json({ data: serviceCity, meta: { last_page: 1, current_page: 1, total: serviceCity.length } }),
  });
}

async function renderHub(serviceCity: readonly unknown[] = SERVICE_CITY): Promise<string> {
  resetCmsClient();
  return renderPage(ServicesHubPage, {
    url: 'https://za-rulem.org/ekaterinburg/services',
    params: { city: 'ekaterinburg' },
    locals: { city: CITY },
    cmsBaseUrl: 'http://cms.test',
    fetch: cms(serviceCity),
  });
}

async function renderGroup(): Promise<string> {
  resetCmsClient();
  return renderPage(ServiceGroupPage, {
    url: 'https://za-rulem.org/ekaterinburg/services/tehpomosch',
    params: { city: 'ekaterinburg', group: 'tehpomosch' },
    locals: { city: CITY },
    cmsBaseUrl: 'http://cms.test',
    fetch: cms(),
  });
}

afterEach(() => {
  resetCmsClient();
});

describe('хаб «Все услуги города»', () => {
  it('услуги города выводятся общими карточками: столько карточек, сколько услуг', async () => {
    const html = await renderHub();

    expect(html).toContain('service-grid');
    /* В фикстуре две записи «услуга × город»: столько же карточек в сетке */
    expect(html.match(/class="service-card"/gu)?.length).toBe(2);
    /* Старый компактный список в услугах хаба больше не используется */
    expect(html).not.toContain('link-card');
  });

  it('карточка ведёт на страницу «услуга × город» и несёт тег ветки', async () => {
    const html = await renderHub();

    expect(html).toContain('href="/ekaterinburg/services/tehpomosch/prikurit-avto"');
    expect(html).toContain('href="/ekaterinburg/services/toplivo/podvoz-benzina"');
    expect(html).toMatch(/service-card__tag[^>]*>Техпомощь</u);
    expect(html).toMatch(/service-card__tag[^>]*>Топливо</u);
  });

  it('описание и цена берутся из записи города, иначе из услуги', async () => {
    const html = await renderHub();

    expect(html).toContain('Прикурим на месте стоянки');
    expect(html).toContain('Привезём бензин на трассу');
    /* Цена города приоритетнее цены услуги */
    expect(html).toContain(formatRublesPrefix(180_000) ?? '');
    expect(html).not.toContain(formatRublesPrefix(150_000) ?? '');
  });

  it('без городских записей хаб показывает все услуги справочника', async () => {
    const html = await renderHub([]);

    expect(html).toContain('service-grid');
    expect(html.match(/class="service-card"/gu)?.length).toBe(3);
    expect(html).toContain('data-fallback="all-services"');
    expect(html).toContain('href="/ekaterinburg/services/tehpomosch/prikurit-avto"');
    expect(html).toContain('href="/ekaterinburg/services/tehpomosch/otogrev-avto"');
  });
});

describe('страница ветки услуг', () => {
  it('услуги ветки — те же карточки, «Разделы» остаются ссылками', async () => {
    const html = await renderGroup();

    expect(html).toContain('service-grid');
    /* Ветка показывает услуги города из записей «услуга × город» — в фикстуре одна */
    expect(html.match(/class="service-card"/gu)?.length).toBe(1);
    expect(html).toContain('href="/ekaterinburg/services/tehpomosch/prikurit-avto"');
    /* Навигационный блок «Разделы» — не услуги: там прежние компактные ссылки */
    expect(html).toContain('link-card');
  });
});

describe('общая сетка и карточка', () => {
  it('страницы берут общий компонент, а не держат копию разметки', () => {
    for (const file of ['src/pages/[city]/services/index.astro', 'src/pages/[city]/services/[group]/index.astro']) {
      const source = readFileSync(file, 'utf8');

      expect(source, `${file}: общая сетка`).toContain("from '@/components/services/ServiceGrid.astro'");
      expect(source, `${file}: без своей разметки карточки`).not.toContain('class="service-card"');
    }
  });

  it('сетка 4/2/1 с зазором и карточка с радиусом 16 и состояниями', () => {
    const grid = readFileSync(`${SERVICES_DIR}ServiceGrid.astro`, 'utf8');

    expect(grid).toContain('grid-template-columns: repeat(4, minmax(0, 1fr))');
    expect(grid).toMatch(/gap:\s*var\(--space-4\)/u);
    expect(grid).toMatch(/@media \(max-width: 1024px\)\s*\{\s*\.service-grid\s*\{[^}]*repeat\(2, minmax\(0, 1fr\)\)/u);
    expect(grid).toMatch(/@media \(max-width: 640px\)\s*\{\s*\.service-grid\s*\{[^}]*minmax\(0, 1fr\)/u);

    const card = readFileSync(`${SERVICES_DIR}ServiceCard.astro`, 'utf8');

    expect(card).toContain('border-radius: var(--radius-card-16)');
    expect(card).toMatch(/\.service-card:hover,\s*\.service-card:focus-visible\s*\{[^}]*border-color:\s*var\(--color-accent\)/u);
    expect(card).toMatch(/\.service-card:hover \.service-card__arrow,\s*\.service-card:focus-visible \.service-card__arrow\s*\{[^}]*background:\s*var\(--color-accent\)/u);
  });
});
