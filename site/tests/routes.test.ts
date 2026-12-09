import { describe, expect, it } from 'vitest';
import { RouteError, STATIC_HUB_ROUTES, routes } from '../src/lib/routes';

describe('реестр маршрутов', () => {
  it('строит адреса шаблонов сайта', () => {
    expect(routes.home()).toBe('/');
    expect(routes.goroda()).toBe('/goroda');
    expect(routes.city('ekaterinburg')).toBe('/ekaterinburg');
    expect(routes.cityServices('moscow')).toBe('/moscow/services');
    expect(routes.serviceInCity('kazan', 'tehpomosch', 'prikurit-avto')).toBe(
      '/kazan/services/tehpomosch/prikurit-avto',
    );
    expect(routes.cityFuelPrices('moscow')).toBe('/moscow/ceny-na-benzin');
    expect(routes.fuelPrices('moscow', 'ai95')).toBe('/moscow/ceny-na-benzin/ai95');
    expect(routes.cenyNaBenzinBrand('rosneft')).toBe('/ceny-na-benzin/rosneft');
    expect(routes.toplivnyeKarty()).toBe('/toplivnye-karty');
    expect(routes.fuelCard('rosneft')).toBe('/toplivnye-karty/rosneft');
    expect(routes.route('m-8')).toBe('/route/m-8');
    expect(routes.blogRoad('m-8')).toBe('/blog/trassy/m-8');
    expect(routes.blogPost('kak-prikurit-avtomobil')).toBe('/blog/kak-prikurit-avtomobil');
    expect(routes.blogCategory('akb')).toBe('/blog/akb');
    expect(routes.blogCategoryPost('akb', 'pochemu-ne-zavoditsya')).toBe('/blog/akb/pochemu-ne-zavoditsya');
    expect(routes.voprosyEntry('dostavka-topliva')).toBe('/voprosy/dostavka-topliva');
    expect(routes.partner('partner-1')).toBe('/partners/partner-1');
    expect(routes.caseEntry('case-1')).toBe('/cases/case-1');
    expect(routes.driverInCity('moscow', 'ai95', 'ivan')).toBe('/drivers/moscow/ai95/ivan');
  });

  it('все адреса без завершающего слэша', () => {
    const urls = [
      routes.city('moscow'),
      routes.serviceInCity('moscow', 'tehpomosch', 'prikurit-avto'),
      routes.fuelPrices('moscow', 'ai92'),
      routes.fuelCard('rosneft'),
      routes.route('a-113'),
      routes.blogRoad('m-4'),
      routes.blogPost('post'),
      routes.blogCategory('toplivo'),
      routes.blogCategoryPost('toplivo', 'post'),
      routes.voprosyEntry('vopros'),
      routes.partner('partner'),
      routes.caseEntry('case'),
      ...STATIC_HUB_ROUTES,
    ];
    for (const url of urls) {
      expect(url.endsWith('/')).toBe(url === '/');
    }
  });

  it('статические хабы уникальны и начинаются со слэша', () => {
    expect(new Set(STATIC_HUB_ROUTES).size).toBe(STATIC_HUB_ROUTES.length);
    for (const hub of STATIC_HUB_ROUTES) expect(hub.startsWith('/')).toBe(true);
  });

  it('не пускает CMS-slug города в URL', () => {
    expect(() => routes.city('saint_petersburg')).toThrow(RouteError);
    expect(() => routes.city('saint-petersburg')).not.toThrow();
  });

  it('не пускает невалидные сегменты', () => {
    expect(() => routes.blogPost('Статья')).toThrow(RouteError);
    expect(() => routes.serviceInCity('moscow', 'tehpomosch', 'a/b')).toThrow(RouteError);
  });

  it('страница блога trassy строится через blogRoad', () => {
    expect(() => routes.blogPost('trassy')).toThrow(RouteError);
    expect(routes.blogRoad('trassy')).toBe('/blog/trassy/trassy');
  });

  it('рубрика trassy не строит ни листинг, ни рубричный адрес поста', () => {
    expect(routes.blogCategory('trassy')).toBe('/blog/trassy');
    expect(() => routes.blogCategoryPost('trassy', 'm-4')).toThrow(RouteError);
    expect(() => routes.blogCategoryPost('toplivo', 'trassy')).toThrow(RouteError);
    expect(() => routes.blogCategory('Рубрика')).toThrow(RouteError);
  });

  it('две страницы одной трассы живут на разных адресах', () => {
    expect(routes.route('m-4')).toBe('/route/m-4');
    expect(routes.blogRoad('m-4')).toBe('/blog/trassy/m-4');
    expect(routes.route('m-4')).not.toBe(routes.blogRoad('m-4'));
    expect(routes.route('m-4').startsWith('/route/')).toBe(true);
    expect(routes.blogRoad('m-4').startsWith('/blog/trassy/')).toBe(true);
  });

  it('городские адреса меню строятся для выбранного города', () => {
    expect(routes.cityServices('tyumen')).toBe('/tyumen/services');
    expect(routes.cityServicesGroup('tyumen', 'tehpomosch')).toBe('/tyumen/services/tehpomosch');
    expect(routes.cityFuelPrices('tyumen')).toBe('/tyumen/ceny-na-benzin');
    expect(routes.cityQueues('tyumen')).toBe('/tyumen/ochered-na-azs');
    expect(routes.cenyNaBenzin()).toBe('/ceny-na-benzin');
    expect(routes.queue()).toBe('/queue');
    expect(routes.goroda()).toBe('/goroda');
  });
});
