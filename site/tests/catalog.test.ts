import { describe, expect, it } from 'vitest';
import {
  cityServiceList,
  findCityByPublicSlug,
  findServiceCityEntry,
  resolveFaq,
  resolveServicePage,
  serviceCanonicalPath,
  serviceCities,
  serviceCityEntrySlug,
  servicesInCity,
} from '../src/lib/catalog';
import { makeCity, makeEntry } from './fixtures/cms';

const cities = [
  makeCity('moscow', 'Москва', 13_010_112),
  makeCity('saint_petersburg', 'Санкт-Петербург', 5_601_911),
  makeCity('nizhny_novgorod', 'Нижний Новгород', 1_226_076),
];
const services = [
  makeEntry('services', 'prikurit-avto', { name: 'Прикурить авто', parent_slug: 'tehpomosch' }),
  makeEntry('services', 'podvoz-benzina', { name: 'Подвоз бензина', parent_slug: 'toplivo' }),
];
const serviceCity = [
  makeEntry('service-city', 'moscow-prikurit-avto', { service: 'prikurit-avto', city: 'moscow' }),
  makeEntry('service-city', 'saint-petersburg-prikurit-avto', {
    service: 'prikurit-avto',
    city: 'saint-petersburg',
  }),
  makeEntry('service-city', 'moscow-podvoz-benzina', { service: 'podvoz-benzina', city: 'moscow' }),
];

describe('город по публичному slug', () => {
  it('находит город через словарь CMS → публичный slug', () => {
    expect(findCityByPublicSlug(cities, 'moscow')?.slug).toBe('moscow');
    expect(findCityByPublicSlug(cities, 'saint-petersburg')?.slug).toBe('saint_petersburg');
    expect(findCityByPublicSlug(cities, 'nizhny-novgorod')?.slug).toBe('nizhny_novgorod');
  });

  it('неизвестный город — null, а не угаданный адрес', () => {
    expect(findCityByPublicSlug(cities, 'neizvestny-gorod')).toBeNull();
    expect(findCityByPublicSlug(cities, 'saint_petersburg')).toBeNull();
  });
});

describe('service-city: сборка и резолв slug', () => {
  it('slug записи = публичный slug города плюс slug услуги', () => {
    expect(serviceCityEntrySlug('moscow', 'prikurit-avto')).toBe('moscow-prikurit-avto');
    expect(serviceCityEntrySlug('saint-petersburg', 'prikurit-avto')).toBe(
      'saint-petersburg-prikurit-avto',
    );
  });

  it('находит запись по собранному slug', () => {
    expect(findServiceCityEntry(serviceCity, 'moscow', 'prikurit-avto')?.slug).toBe(
      'moscow-prikurit-avto',
    );
    expect(findServiceCityEntry(serviceCity, 'moscow', 'podvoz-benzina')?.slug).toBe(
      'moscow-podvoz-benzina',
    );
  });

  it('не отдаёт запись с чужими связями или неизвестным городом', () => {
    const broken = [
      makeEntry('service-city', 'moscow-prikurit-avto', { service: 'podvoz-benzina', city: 'moscow' }),
    ];
    expect(findServiceCityEntry(broken, 'moscow', 'prikurit-avto')).toBeNull();
    expect(findServiceCityEntry(serviceCity, 'kazan', 'prikurit-avto')).toBeNull();
  });
});

describe('услуги города и перелинковка', () => {
  it('отбирает услуги города и ветки', () => {
    expect(servicesInCity(serviceCity, services, 'moscow').map((link) => link.service.slug)).toEqual([
      'prikurit-avto',
      'podvoz-benzina',
    ]);
    expect(
      servicesInCity(serviceCity, services, 'moscow', 'toplivo').map((link) => link.service.slug),
    ).toEqual(['podvoz-benzina']);
  });

  it('список «в других городах» исключает текущий город и повторы', () => {
    expect(serviceCities(serviceCity, 'prikurit-avto', 'moscow')).toEqual(['saint-petersburg']);
    expect(serviceCities(serviceCity, 'prikurit-avto')).toEqual(['moscow', 'saint-petersburg']);
  });

  it('canonical дубля ведёт на основную услугу', () => {
    expect(serviceCanonicalPath('moscow', 'tehpomosch', 'podvoz-topliva')).toBe(
      '/moscow/services/toplivo/podvoz-benzina',
    );
    expect(serviceCanonicalPath('moscow', 'tehpomosch', 'prikurit-avto')).toBe(
      '/moscow/services/tehpomosch/prikurit-avto',
    );
  });
});

describe('услуги города: фолбэк на общий справочник', () => {
  it('город с записями service-city получает региональный список без фолбэка', () => {
    const report = cityServiceList(serviceCity, services, 'moscow');
    expect(report.fallback).toBe(false);
    expect(report.items.map((item) => item.href)).toEqual([
      '/moscow/services/tehpomosch/prikurit-avto',
      '/moscow/services/toplivo/podvoz-benzina',
    ]);
    expect(report.items.every((item) => item.entry !== null)).toBe(true);
  });

  it('город без записей показывает все услуги справочника с адресами города', () => {
    const report = cityServiceList(serviceCity, services, 'kazan');
    expect(report.fallback).toBe(true);
    expect(report.items.map((item) => [item.group, item.href])).toEqual([
      ['tehpomosch', '/kazan/services/tehpomosch/prikurit-avto'],
      ['toplivo', '/kazan/services/toplivo/podvoz-benzina'],
    ]);
    expect(report.items.every((item) => item.entry === null)).toBe(true);
  });

  it('пустой справочник даёт пустой список, а не исключение', () => {
    expect(cityServiceList(serviceCity, [], 'kazan')).toEqual({ fallback: true, items: [] });
    expect(cityServiceList([], [], 'kazan')).toEqual({ fallback: true, items: [] });
  });

  it('услуги без известной ветки в фолбэк не попадают', () => {
    const withoutGroup = [makeEntry('services', 'bez-vetki', { name: 'Без ветки' })];
    expect(cityServiceList([], withoutGroup, 'kazan').items).toEqual([]);
  });
});

describe('резолв страницы услуги в городе', () => {
  it('находит услугу и городскую запись', () => {
    expect(resolveServicePage(services, serviceCity, 'moscow', 'tehpomosch', 'prikurit-avto')).toMatchObject({
      service: { slug: 'prikurit-avto' },
      entry: { slug: 'moscow-prikurit-avto' },
    });
  });

  it('без записи service-city отдаёт услугу с пустой городской записью, а не 404', () => {
    const page = resolveServicePage(services, serviceCity, 'kazan', 'toplivo', 'podvoz-benzina');
    expect(page?.service.slug).toBe('podvoz-benzina');
    expect(page?.entry).toBeNull();
  });

  it('неизвестная услуга и чужая ветка — null (404)', () => {
    expect(resolveServicePage(services, serviceCity, 'moscow', 'tehpomosch', 'net-takoy')).toBeNull();
    expect(resolveServicePage(services, serviceCity, 'moscow', 'toplivo', 'prikurit-avto')).toBeNull();
  });
});

describe('FAQ услуги', () => {
  const faq = [
    makeEntry('faq', 'faq-1', { question: 'Первый?' }),
    makeEntry('faq', 'faq-2', { question: 'Второй?' }),
  ];

  it('резолвит ссылки в порядке записи и пропускает битые', () => {
    expect(resolveFaq(faq, ['faq-2', 'net', 'faq-1']).map((entry) => entry.slug)).toEqual([
      'faq-2',
      'faq-1',
    ]);
  });

  it('убирает повторы', () => {
    expect(resolveFaq(faq, ['faq-1', 'faq-1']).map((entry) => entry.slug)).toEqual(['faq-1']);
  });
});
