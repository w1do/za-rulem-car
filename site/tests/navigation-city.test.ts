import { describe, expect, it } from 'vitest';
import type { MenuContent } from '../src/lib/cms/content';
import type { MenuGroup, MenuLink, MenuItem } from '../src/lib/navigation';
import { buildMegaMenu, buildMenuPromo, isMenuItem } from '../src/lib/navigation';
import { makeCategory, makeCity, makeEntry, makePost } from './fixtures/cms';

function menuContent(): MenuContent {
  return {
    services: [
      makeEntry('services', 'prikurit-avto', { name: 'Прикурить', parent_slug: 'tehpomosch' }),
      makeEntry('services', 'otogrev-avto', { name: 'Отогрев', parent_slug: 'tehpomosch' }),
      makeEntry('services', 'zamena-akkumulyatora', { name: 'Замена АКБ', parent_slug: 'tehpomosch' }),
      makeEntry('services', 'vytaschit-iz-gryazi-lebedkoy', { name: 'Лебёдка', parent_slug: 'tehpomosch' }),
      makeEntry('services', 'avtoelektrik', { name: 'Автоэлектрик', parent_slug: 'tehpomosch' }),
    ],
    fuelTypes: [makeEntry('fuel-types', 'ai95', { name: 'АИ-95' })],
    fuelCards: [makeEntry('fuel-cards', 'lukoil', { name: 'Лукойл' })],
    cities: [
      makeCity('tyumen', 'Тюмень', 800_000, { region_name: 'Тюменская область' }),
      makeCity('moscow', 'Москва', 13_000_000),
    ],
    posts: [],
    categories: [makeCategory(22, 'akb'), makeCategory(23, 'trassy')],
  };
}

function links(groups: readonly MenuGroup[]): readonly MenuLink[] {
  return groups.flatMap((group) => group.links);
}

function items(groups: readonly MenuGroup[]): readonly MenuItem[] {
  return links(groups).filter(isMenuItem);
}

function group(groups: readonly MenuGroup[], title: string): MenuGroup {
  const found = groups.find((item) => item.title === title);
  if (found === undefined) throw new Error(`Нет группы «${title}»`);
  return found;
}

function hrefOf(groups: readonly MenuGroup[], label: string): string | undefined {
  return links(groups).find((link) => link.label === label)?.href;
}

describe('мега-меню и город', () => {
  const withCity = buildMegaMenu(menuContent(), 'tyumen');
  const withoutCity = buildMegaMenu(menuContent(), null);

  it('городские ссылки ведут в выбранный город', () => {
    expect(hrefOf(withCity, 'Техпомощь на дороге')).toBe('/tyumen/services/tehpomosch');
    expect(hrefOf(withCity, 'Прикурить')).toBe('/tyumen/services/tehpomosch/prikurit-avto');
    expect(hrefOf(withCity, 'Цены на бензин')).toBe('/tyumen/ceny-na-benzin');
    expect(hrefOf(withCity, 'Очереди на АЗС')).toBe('/tyumen/ochered-na-azs');
    expect(group(withCity, 'Услуги').more?.href).toBe('/tyumen/services');
  });

  it('без города городские ссылки ведут в нейтральные разделы', () => {
    expect(hrefOf(withoutCity, 'Техпомощь на дороге')).toBe('/goroda');
    expect(hrefOf(withoutCity, 'Прикурить')).toBe('/goroda');
    expect(hrefOf(withoutCity, 'Цены на бензин')).toBe('/ceny-na-benzin');
    expect(hrefOf(withoutCity, 'Очереди на АЗС')).toBe('/queue');
    expect(group(withoutCity, 'Услуги').more?.href).toBe('/goroda');
  });

  it('ссылки без городской страницы остаются нейтральными', () => {
    for (const groups of [withCity, withoutCity]) {
      expect(hrefOf(groups, 'Автопомощь на карте')).toBe('/avtopomoshch');
      expect(hrefOf(groups, 'Топливные карты')).toBe('/toplivnye-karty');
      expect(hrefOf(groups, 'Блог')).toBe('/blog');
      expect(group(groups, 'Города').more?.href).toBe('/goroda');
    }
  });

  it('город меняет адреса, а не подставляет ekaterinburg', () => {
    const cityHrefs = links(withCity).map((link) => link.href);
    expect(cityHrefs.some((href) => href.startsWith('/tyumen/'))).toBe(true);
    expect(cityHrefs.some((href) => href.includes('/ekaterinburg'))).toBe(false);
  });

  it('колонки короткие: остальное уходит в ссылки «Все …»', () => {
    expect(group(withCity, 'Услуги').links.length).toBeLessThanOrEqual(6);
    expect(group(withCity, 'Топливо').links.length).toBeLessThanOrEqual(5);
    expect(group(withCity, 'Партнёры и карты').links.length).toBeLessThanOrEqual(4);
    expect(group(withCity, 'Полезное').links.length).toBeLessThanOrEqual(6);
    expect(group(withCity, 'Услуги').more).not.toBeNull();
    expect(group(withCity, 'Партнёры и карты').more).not.toBeNull();
  });

  it('марки топлива схлопнуты в один пункт с перечнем в описании', () => {
    const fuel = group(withCity, 'Топливо');
    expect(fuel.links.some((link) => link.label === 'АИ-95')).toBe(false);
    const prices = fuel.links.find((link) => link.label === 'Цены на бензин');
    expect(prices !== undefined && isMenuItem(prices) ? prices.description : null).toBe(
      'АИ-92, АИ-95, ДТ в вашем городе',
    );
  });

  it('у каждого пункта своя иконка и пояснение, повторов нет', () => {
    const shown = items(withCity);
    expect(shown.length).toBeGreaterThan(0);
    for (const link of shown) {
      expect(link.href.startsWith('/')).toBe(true);
      expect(link.label.length).toBeGreaterThan(0);
      expect(link.icon.length).toBeGreaterThan(0);
      expect(link.description.length).toBeGreaterThan(0);
      expect(link.description.endsWith('.')).toBe(false);
    }

    const services = group(withCity, 'Услуги').links.filter(isMenuItem);
    expect(services.map((link) => link.icon)).toEqual(['tow-truck', 'canister', 'bolt', 'defrost', 'battery', 'tow-truck']);
  });

  it('города — компактный список без плиток и описаний', () => {
    const cities = group(withCity, 'Города');
    expect(cities.compact).toBe(true);
    expect(cities.links.map((link) => link.label)).toEqual(['Тюмень', 'Москва']);
    for (const link of cities.links) expect(isMenuItem(link)).toBe(false);
  });

  it('все адреса меню — канонические пути сайта', () => {
    for (const link of links(withCity)) {
      expect(link.href.startsWith('/')).toBe(true);
      expect(link.href.endsWith('/')).toBe(false);
      expect(link.href.includes('//')).toBe(false);
      expect(link.href).toMatch(/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/);
    }
  });
});

describe('карточка блога в мега-меню', () => {
  const categories = [makeCategory(22, 'akb'), makeCategory(23, 'trassy')];
  const older = makePost('staryy-post', 'Старый пост', {
    published_at: '2026-12-01T09:00:00+00:00',
    primary_category_id: 22,
    categories: [22],
    seo: {
      title: null,
      description: 'Короткое описание',
      canonical: null,
      robots: null,
      og_title: null,
      og_description: null,
      og_image: null,
    },
  });
  const newest = makePost('novyy-post', 'Новый пост', {
    published_at: '2026-12-08T09:00:00+00:00',
    primary_category_id: 22,
    categories: [22],
    cover: { id: 5, url: 'https://example.com/cover.webp', alt: 'Машина на дороге' },
  });
  const draft = makePost('chernovik', 'Черновик', {
    status: 'draft',
    published_at: null,
    cover: { id: 6, url: 'https://example.com/draft.webp', alt: null },
  });

  it('берёт последний опубликованный пост с обложкой и рубричный адрес', () => {
    expect(buildMenuPromo([older, newest, draft], categories)).toEqual({
      href: '/blog/akb/novyy-post',
      title: 'Новый пост',
      description: null,
      image: { src: 'https://example.com/cover.webp', alt: 'Машина на дороге' },
    });
  });

  it('пост рубрики trassy ведёт на страницу трассы', () => {
    const trassy = makePost('m-4', 'М-4', { primary_category_id: 23, categories: [23] });
    expect(buildMenuPromo([trassy], categories)?.href).toBe('/blog/trassy/m-4');
  });

  it('пост без рубрики остаётся на /blog/{slug}', () => {
    const plain = makePost('bez-rubriki', 'Без рубрики', { primary_category_id: null, categories: [] });
    expect(buildMenuPromo([plain], categories)?.href).toBe('/blog/bez-rubriki');
  });

  it('без обложки карточка остаётся без картинки', () => {
    const promo = buildMenuPromo([older], categories);
    expect(promo?.image).toBeNull();
    expect(promo?.href).toBe('/blog/akb/staryy-post');
  });

  it('без опубликованных постов карточки нет', () => {
    expect(buildMenuPromo([draft], categories)).toBeNull();
  });
});
