import { describe, expect, it } from 'vitest';
import type { FuelCardEntry, FuelCardValues } from '../src/lib/cms/collections';
import { emptySiteContent } from '../src/lib/cms/content';
import type { SiteContent } from '../src/lib/cms/content';
import { isFuelPricePageIndexable, isLegacyRegisteredPath } from '../src/lib/indexability';
import legacyRegistry from '../src/lib/legacy-registry.json';
import { collectSitemapEntries } from '../src/lib/sitemap';
import { makeCity, makeEntry } from './fixtures/cms';

const SITE_URL = 'https://za-rulem.org';

/** Города реестра: первый сегмент адресов городских разделов. */
const CITY_FAMILIES: ReadonlySet<string> = new Set([
  'ceny-na-benzin',
  'services',
  'drivers',
  'chat-voditeley',
  'ochered-na-azs',
  'azs',
]);

const registryPaths: readonly string[] = legacyRegistry;

const registryCities: readonly string[] = [
  ...new Set(
    registryPaths
      .map((path) => path.split('/'))
      .filter((segments) => segments.length > 2 && CITY_FAMILIES.has(segments[2] ?? ''))
      .map((segments) => segments[1] ?? ''),
  ),
].sort();

function content(extra: Partial<SiteContent> = {}): SiteContent {
  return {
    ...emptySiteContent(),
    cities: registryCities.map((slug) => makeCity(slug, slug, 1000)),
    ...extra,
  };
}

function locationsOf(value: SiteContent): readonly string[] {
  // Чат выключен: без старого API его страницы в noindex и в карту не входят.
  return collectSitemapEntries(value, SITE_URL, [], { chatEnabled: false }).map((item) => item.loc);
}

function station(slug: string, extra: FuelCardValues = {}): FuelCardEntry {
  return makeEntry('fuel-cards', slug, {
    name: slug,
    kind: 'station',
    price_page_enabled: true,
    description: `Сеть АЗС ${slug}`,
    ...extra,
  });
}

describe('legacy-registry.json', () => {
  it('содержит пути реестра без хоста и завершающего слэша', () => {
    expect(registryPaths.length).toBeGreaterThan(1800);
    expect(new Set(registryPaths).size).toBe(registryPaths.length);
    for (const path of registryPaths) {
      expect(path.startsWith('/'), path).toBe(true);
      expect(path.length > 1 && path.endsWith('/'), path).toBe(false);
      expect(path.includes('{'), path).toBe(false);
      expect(/^https?:/.test(path), path).toBe(false);
    }
  });

  it('отвечает на запрос адреса до нормализации', () => {
    expect(isLegacyRegisteredPath('/sochi')).toBe(true);
    expect(isLegacyRegisteredPath('/sochi/')).toBe(true);
    expect(isLegacyRegisteredPath('/sochi?utm=1')).toBe(true);
    expect(isLegacyRegisteredPath('/nikuda-ne-vhodit')).toBe(false);
  });

  it('не знает городских страниц марок топлива: их на старом сайте не было', () => {
    expect(isLegacyRegisteredPath('/moscow/ceny-na-benzin/ai95')).toBe(false);
    expect(isLegacyRegisteredPath('/moscow/ceny-na-benzin/rosneft')).toBe(true);
  });
});

describe('карта сайта и реестр старых адресов', () => {
  const locations = locationsOf(content());

  it('городские хабы и разделы реестра на месте', () => {
    const missing = registryPaths.filter((path) => {
      const segments = path.split('/');
      const isCityHub = segments.length === 2 && registryCities.includes(segments[1] ?? '');
      const isCityHubSection =
        segments.length === 3 &&
        ['services', 'drivers', 'ceny-na-benzin', 'ochered-na-azs'].includes(segments[2] ?? '');
      return isCityHub || isCityHubSection;
    });
    expect(missing.length).toBeGreaterThan(0);
    const absent = missing.filter((path) => !locations.includes(`${SITE_URL}${path}`));
    expect(absent, `вне карты: ${absent.join(', ')}`).toEqual([]);
  });

  it('хабы веток услуг реестра на месте', () => {
    const groupHubs = registryPaths.filter((path) => {
      const segments = path.split('/');
      return segments.length === 4 && segments[2] === 'services' && !CITY_FAMILIES.has(segments[3] ?? '');
    });
    expect(groupHubs.length).toBeGreaterThan(100);
    const absent = groupHubs.filter((path) => !locations.includes(`${SITE_URL}${path}`));
    expect(absent, `вне карты: ${absent.join(', ')}`).toEqual([]);
  });

  it('пары «сеть × город» из реестра в карте, остальные закрыты', () => {
    const card = station('rosneft');
    const withCard = locationsOf(content({ fuelCards: [card] }));
    expect(withCard).toContain(`${SITE_URL}/moscow/ceny-na-benzin/rosneft`);
    expect(withCard).toContain(`${SITE_URL}/sochi/ceny-na-benzin/rosneft`);
    // Пары нет в реестре — адрес не старый и остаётся в noindex.
    expect(withCard).not.toContain(`${SITE_URL}/perm/ceny-na-benzin/rosneft`);
  });

  it('марки топлива × город не попадают в карту ни в одном городе', () => {
    const fuel = makeEntry('fuel-types', 'ai95', { name: 'АИ-95' });
    const withFuel = locationsOf(content({ fuelTypes: [fuel] }));
    expect(withFuel).toContain(`${SITE_URL}/moscow/ceny-na-benzin`);
    expect(withFuel.filter((loc) => loc.endsWith('/ceny-na-benzin/ai95'))).toEqual([]);
  });
});

describe('индексируемость пары «× город»', () => {
  it('сеть из реестра с открытой карточкой индексируется, без реестра — нет', () => {
    const card = station('rosneft');
    expect(isFuelPricePageIndexable('moscow', { kind: 'brand', entry: card })).toBe(true);
    expect(isFuelPricePageIndexable('yekaterinburg', { kind: 'brand', entry: card })).toBe(false);
  });

  it('марка топлива в городе в noindex: поштучной записи CMS для пары нет', () => {
    const fuel = makeEntry('fuel-types', 'ai95', { name: 'АИ-95' });
    expect(isFuelPricePageIndexable('moscow', { kind: 'fuel', entry: fuel })).toBe(false);
  });
});

describe('карта сайта: только разрешённые шаблоны', () => {
  const fuel = makeEntry('fuel-types', 'ai95', { name: 'АИ-95' });
  const card = station('rosneft');
  const brokenCard = station('lukoil', { price_page_enabled: false });
  const locations = locationsOf(content({ fuelTypes: [fuel], fuelCards: [card, brokenCard] }));

  const ALLOWED: readonly RegExp[] = [
    /^\/$/,
    /^\/(goroda|about|privacy-policy|terms|testimonials|pochemu-neobhodima-predoplata|avtopomoshch|azs|azs\/[^/]+|queue|calculator|contacts|chats|chat|toplivnye-karty|toplivnye-karty\/[^/]+|route|route\/[^/]+|blog|blog\/[^/]+|blog\/trassy\/[^/]+|voprosy|voprosy\/[^/]+|partners|partners\/[^/]+|cases|cases\/[^/]+|drivers|ceny-na-benzin|ceny-na-benzin\/[^/]+)$/,
    /^\/[^/]+$/,
    /^\/[^/]+\/(services|services\/[^/]+|services\/[^/]+\/[^/]+|ceny-na-benzin|ceny-na-benzin\/[^/]+|drivers|ochered-na-azs)$/,
  ];

  it('каждый адрес карты — известный шаблон сайта', () => {
    const unknown = locations.filter((loc) => {
      const path = loc.replace(SITE_URL, '');
      return !ALLOWED.some((pattern) => pattern.test(path));
    });
    expect(unknown, `неизвестные шаблоны: ${unknown.join(', ')}`).toEqual([]);
  });

  it('страница в noindex в карту не попадает', () => {
    expect(locations).not.toContain(`${SITE_URL}/moscow/ceny-na-benzin/ai95`);
    expect(locations).not.toContain(`${SITE_URL}/moscow/ceny-na-benzin/lukoil`);
    expect(locations).toContain(`${SITE_URL}/moscow/ceny-na-benzin/rosneft`);
  });

  it('карта не раздувается на порядок: один город — считанные адреса', () => {
    const perCity = locations.filter((loc) => loc.startsWith(`${SITE_URL}/moscow`));
    expect(perCity.length).toBeLessThanOrEqual(16);
    expect(locations.length).toBeLessThan(registryCities.length * 8);
  });
});
