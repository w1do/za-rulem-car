import { describe, expect, it } from 'vitest';
import {
  distanceLabel,
  formatCoords,
  haversineKm,
  nearbyList,
  partnerDistance,
  rankNearby,
  searchNearby,
} from '../src/lib/nearby';
import type { NearbyPartner } from '../src/lib/nearby';

/**
 * Чистая логика карточек ближайших сервисов: расстояние, порядок карточек,
 * поиск и лимит выдачи. Данные собирает серверный `map-partners-data`, поэтому
 * здесь только те поля, которые участвуют в расчёте.
 */

function partner(name: string, overrides: Partial<NearbyPartner> = {}): NearbyPartner {
  return {
    slug: name.toLowerCase(),
    name,
    initials: name.slice(0, 1).toUpperCase(),
    description: null,
    discount: null,
    services: [],
    phone: null,
    siteUrl: null,
    href: `/partners/${name.toLowerCase()}`,
    logo: null,
    sort: null,
    point: null,
    cities: [],
    ...overrides,
  };
}

const POINT = { latitude: 55, longitude: 37 };
const NEAR_CITY = { slug: 'near', name: 'Ближний', latitude: 55.1, longitude: 37 };
const FAR_CITY = { slug: 'far', name: 'Дальний', latitude: 56, longitude: 37 };

describe('расстояние между точками', () => {
  it('считает километры по большому кругу', () => {
    const moscow = { latitude: 55.7558, longitude: 37.6173 };
    const spb = { latitude: 59.9343, longitude: 30.3351 };

    expect(haversineKm(moscow, moscow)).toBe(0);
    expect(haversineKm(moscow, spb)).toBeGreaterThan(630);
    expect(haversineKm(moscow, spb)).toBeLessThan(640);
    expect(haversineKm(spb, moscow)).toBeCloseTo(haversineKm(moscow, spb), 6);
  });

  it('подписывает расстояние по-русски: около города — с десятыми', () => {
    expect(distanceLabel(3.44)).toBe('≈ 3,4 км');
    expect(distanceLabel(0)).toBe('≈ 0,0 км');
    expect(distanceLabel(12.4)).toBe('≈ 12 км');
    expect(distanceLabel(1250.2)).toContain('1\u00a0250 км');
  });

  it('показывает координаты с пятью знаками', () => {
    expect(formatCoords({ latitude: 55.7558, longitude: 37.6173 })).toBe('55.75580, 37.61730');
  });
});

describe('расстояние до партнёра', () => {
  it('берёт минимум по центрам городов партнёра', () => {
    const distance = partnerDistance(partner('Сервис', { cities: [FAR_CITY, NEAR_CITY] }), POINT);

    expect(distance).not.toBeNull();
    expect(distance?.cityName).toBe('Ближний');
    expect(distance?.km).toBeGreaterThan(10);
    expect(distance?.km).toBeLessThan(12);
  });

  it('свои координаты партнёра важнее центров городов', () => {
    const distance = partnerDistance(
      partner('Сервис', { point: { latitude: 56, longitude: 37 }, cities: [NEAR_CITY] }),
      POINT,
    );

    expect(distance?.cityName).toBe('Ближний');
    expect(distance?.km).toBeGreaterThan(110);
  });

  it('без координат и городов расстояния нет', () => {
    expect(partnerDistance(partner('Сервис'), POINT)).toBeNull();
  });
});

describe('ранжирование карточек', () => {
  it('с точкой ставит ближних первыми, без координат — в конце', () => {
    const ranked = rankNearby(
      [
        partner('Без координат', { sort: 1 }),
        partner('Дальний', { cities: [FAR_CITY], sort: 2 }),
        partner('Ближний', { cities: [NEAR_CITY], sort: 9 }),
      ],
      POINT,
    );

    expect(ranked.map((item) => item.partner.name)).toEqual(['Ближний', 'Дальний', 'Без координат']);
    expect(ranked[0]?.km).toBeLessThan(ranked[1]?.km ?? 0);
    expect(ranked[2]?.km).toBeNull();
  });

  it('без точки сохраняет порядок CMS по sort, затем по названию', () => {
    const ranked = rankNearby(
      [
        partner('Второй', { sort: 2 }),
        partner('Третий', { sort: 2 }),
        partner('Первый', { sort: 1 }),
        partner('Без сортировки'),
      ],
      null,
    );

    expect(ranked.map((item) => item.partner.name)).toEqual([
      'Первый',
      'Второй',
      'Третий',
      'Без сортировки',
    ]);
    expect(ranked.every((item) => item.km === null)).toBe(true);
  });
});

describe('поиск по карточкам', () => {
  const partners = [
    partner('Северный ветер', { services: ['Прикурить авто', 'Доставка топлива'] }),
    partner('Эвакуатор 24', { services: ['Эвакуация'] }),
  ];

  it('ищет по названию и услуге без учёта регистра', () => {
    expect(searchNearby(partners, 'северный')).toHaveLength(1);
    expect(searchNearby(partners, 'ТОПЛИВА')).toHaveLength(1);
    expect(searchNearby(partners, 'эвакуатор').map((item) => item.name)).toEqual(['Эвакуатор 24']);
  });

  it('«ё» ищется как «е», пустой запрос возвращает всех', () => {
    const withYo = [partner('Ёж-сервис'), ...partners];

    expect(searchNearby(withYo, 'еж').map((item) => item.name)).toEqual(['Ёж-сервис']);
    expect(searchNearby(partners, '')).toHaveLength(2);
  });

  it('«нет совпадений» — пустая выдача, лимит не больше списка', () => {
    expect(searchNearby(partners, 'шиномонтаж')).toHaveLength(0);

    const list = nearbyList(partners, POINT, '', 1);
    expect(list.items).toHaveLength(1);
    expect(list.total).toBe(2);
  });
});

describe('выдача панели', () => {
  it('сортирует после поиска и режет по лимиту', () => {
    const partners = [
      partner('Дальний', { cities: [FAR_CITY], services: ['Эвакуатор'] }),
      partner('Ближний', { cities: [NEAR_CITY], services: ['Эвакуатор'] }),
      partner('Ближний-2', { cities: [NEAR_CITY], services: ['Прикурить'] }),
    ];

    const list = nearbyList(partners, POINT, 'эвакуатор', 1);

    expect(list.total).toBe(2);
    expect(list.items.map((item) => item.partner.name)).toEqual(['Ближний']);
  });

  it('без точки и запроса показывает весь список по sort', () => {
    const list = nearbyList(
      [partner('Второй', { sort: 2 }), partner('Первый', { sort: 1 })],
      null,
      '',
      6,
    );

    expect(list.items.map((item) => item.partner.name)).toEqual(['Первый', 'Второй']);
    expect(list.total).toBe(2);
  });
});
