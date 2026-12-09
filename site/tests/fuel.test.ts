import { describe, expect, it } from 'vitest';
import type { FuelCardEntry, FuelTypeEntry } from '../src/lib/cms/collections';
import {
  fuelCardCanonicalPath,
  fuelPriceCanonicalPath,
  isFuelPriceBrandPageEnabled,
  resolveFuelBrandLanding,
  resolveFuelPricePage,
} from '../src/lib/fuel';
import { makeEntry } from './fixtures/cms';

const fuelTypes: FuelTypeEntry[] = [makeEntry('fuel-types', 'ai95', { name: 'АИ-95', octane: 95 })];
const fuelCards: FuelCardEntry[] = [
  makeEntry('fuel-cards', 'ai95', { name: 'Марка-тёзка', kind: 'station', price_page_enabled: true }),
  makeEntry('fuel-cards', 'lukoil', { name: 'Лукойл', kind: 'station', price_page_enabled: true }),
  makeEntry('fuel-cards', 'kondor', { name: 'Кондор', kind: 'card', price_page_enabled: true }),
  makeEntry('fuel-cards', 'tpk', { name: 'ТПК', kind: 'station', price_page_enabled: false }),
  makeEntry('fuel-cards', 'signal', { name: 'Сигнал', kind: 'station' }),
];

describe('роутер /{city}/ceny-na-benzin/{slug}: марка топлива → бренд → 404', () => {
  it('марка топлива важнее бренда с тем же slug', () => {
    const page = resolveFuelPricePage(fuelTypes, fuelCards, 'ai95');
    expect(page?.kind).toBe('fuel');
    expect(page?.entry.slug).toBe('ai95');
  });

  it('бренд со станцией и включёнными ценами — страница цен', () => {
    const page = resolveFuelPricePage(fuelTypes, fuelCards, 'lukoil');
    expect(page?.kind).toBe('brand');
    expect(page?.entry.slug).toBe('lukoil');
  });

  it('карта и выключенные цены — страница бренда с заглушкой, неизвестный slug — 404', () => {
    expect(resolveFuelPricePage(fuelTypes, fuelCards, 'kondor')).toMatchObject({
      kind: 'brand',
      pricePageEnabled: false,
    });
    expect(resolveFuelPricePage(fuelTypes, fuelCards, 'tpk')).toMatchObject({
      kind: 'brand',
      pricePageEnabled: false,
    });
    expect(resolveFuelPricePage(fuelTypes, fuelCards, 'xxx')).toBeNull();
  });

  it('цена бренда включается по умолчанию, если флаг не выставлен', () => {
    const signal = fuelCards.find((entry) => entry.slug === 'signal');
    expect(signal === undefined ? null : isFuelPriceBrandPageEnabled(signal)).toBe(true);
  });
});

describe('бренд по городам /ceny-na-benzin/{brand}', () => {
  it('находит любой опубликованный бренд', () => {
    expect(resolveFuelBrandLanding(fuelCards, 'lukoil')?.slug).toBe('lukoil');
    expect(resolveFuelBrandLanding(fuelCards, 'tpk')?.slug).toBe('tpk');
  });

  it('неизвестный бренд — null (404)', () => {
    expect(resolveFuelBrandLanding(fuelCards, 'xxx')).toBeNull();
  });
});

describe('canonical страницы цен', () => {
  const tatneft: FuelCardEntry = makeEntry('fuel-cards', 'tatneft', {
    name: 'Татнефть',
    kind: 'station',
    price_page_enabled: true,
    seo_canonical: 'https://za-rulem.org/toplivnye-karty/tatneft',
  });

  it('у городской страницы бренда — canonical глобальной карты из CMS', () => {
    expect(fuelPriceCanonicalPath('voronezh', tatneft)).toBe('/toplivnye-karty/tatneft');
  });

  it('у марки топлива без значения CMS — собственный адрес страницы', () => {
    expect(fuelPriceCanonicalPath('voronezh', fuelTypes[0]!)).toBe('/voronezh/ceny-na-benzin/ai95');
  });

  it('глобальная карточка канонизируется на свой адрес', () => {
    expect(fuelCardCanonicalPath(tatneft)).toBe('/toplivnye-karty/tatneft');
    expect(fuelCardCanonicalPath(fuelCards[1]!)).toBe('/toplivnye-karty/lukoil');
  });
});
