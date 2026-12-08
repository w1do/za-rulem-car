import { describe, expect, it } from 'vitest';
import {
  CitySlugCollisionError,
  CitySlugError,
  CMS_CITY_SLUGS,
  citySlugIndex,
  isPublicCitySlug,
  publicCitySlug,
  uniquePublicCitySlugs,
} from '../src/lib/cities';

/** Пары «CMS-slug → публичный slug», по которым проверяется правило и обратный резолв. */
const PAIRS: readonly (readonly [string, string])[] = [
  ['moscow', 'moscow'],
  ['novosibirsk', 'novosibirsk'],
  ['kazan', 'kazan'],
  ['chelyabinsk', 'chelyabinsk'],
  ['saint_petersburg', 'saint-petersburg'],
  ['saint-petersburg', 'saint-petersburg'],
  ['nizhny_novgorod', 'nizhny-novgorod'],
  ['yoshkar_ola', 'yoshkar-ola'],
  ['veliky_novgorod', 'veliky-novgorod'],
  ['yekaterinburg', 'ekaterinburg'],
  ['artyom', 'artem'],
  ['yessentuki', 'essentuki'],
  ['velikiye_luki', 'velikie-luki'],
  ['ozyorsk', 'ozersk'],
  ['zheleznogorsk_kurskaya', 'zheleznogorsk'],
];

describe('правило публичного slug-а города', () => {
  it('заменяет подчёркивание дефисом', () => {
    expect(publicCitySlug('saint_petersburg')).toBe('saint-petersburg');
    expect(publicCitySlug('nizhny_novgorod')).toBe('nizhny-novgorod');
    expect(publicCitySlug('naberezhnye_chelny')).toBe('naberezhnye-chelny');
  });

  it('принимает и CMS-slug, и уже дефисную форму: адрес один', () => {
    expect(publicCitySlug('saint-petersburg')).toBe(publicCitySlug('saint_petersburg'));
    expect(publicCitySlug('saint-petersburg')).toBe('saint-petersburg');
  });

  it('оставляет совпадающие slug без изменений', () => {
    for (const [cmsSlug, expected] of PAIRS) {
      expect(publicCitySlug(cmsSlug)).toBe(expected);
    }
  });

  it('применяет явные исключения — их шесть', () => {
    expect(Object.keys(CMS_CITY_SLUGS)).toHaveLength(6);
    expect(publicCitySlug('yekaterinburg')).toBe('ekaterinburg');
    expect(publicCitySlug('artyom')).toBe('artem');
    expect(publicCitySlug('yessentuki')).toBe('essentuki');
    expect(publicCitySlug('velikiye_luki')).toBe('velikie-luki');
    expect(publicCitySlug('ozyorsk')).toBe('ozersk');
    expect(publicCitySlug('zheleznogorsk_kurskaya')).toBe('zheleznogorsk');
  });

  it('не строит адрес из непубличной формы: это ошибка, а не догадка', () => {
    expect(() => publicCitySlug('Moscow')).toThrow(CitySlugError);
    expect(() => publicCitySlug('saint petersburg')).toThrow(CitySlugError);
    expect(() => publicCitySlug('saint__petersburg')).toThrow(/Неизвестный slug города/);
  });

  it('проверяет публичную форму slug', () => {
    expect(isPublicCitySlug('saint-petersburg')).toBe(true);
    expect(isPublicCitySlug('saint_petersburg')).toBe(false);
    expect(isPublicCitySlug('Ekaterinburg')).toBe(false);
  });
});

describe('обратный резолв публичный slug → CMS-slug', () => {
  it('однозначен для всех форм: публичный адрес знает свой CMS-slug', () => {
    // `saint-petersburg` — дубль формы `saint_petersburg`: в CMS он один, коллизия ниже.
    const canonical = PAIRS.filter(([cmsSlug]) => cmsSlug !== 'saint-petersburg');
    const index = citySlugIndex(canonical.map(([cmsSlug]) => cmsSlug));
    for (const [cmsSlug, publicSlug] of PAIRS) {
      expect(publicCitySlug(cmsSlug)).toBe(publicSlug);
    }
    for (const [cmsSlug, publicSlug] of canonical) {
      expect(index.get(publicSlug)).toBe(cmsSlug);
    }
  });

  it('две разные формы одного города — коллизия обратного резолва', () => {
    expect(() => citySlugIndex(['saint_petersburg', 'saint-petersburg'])).toThrow(CitySlugCollisionError);
    expect(() => citySlugIndex(['yekaterinburg', 'ekaterinburg'])).toThrow(CitySlugCollisionError);
  });

  it('сообщает, какие CMS-slug-и схлопнулись в один адрес', () => {
    const error = (() => {
      try {
        citySlugIndex(['saint-petersburg', 'saint_petersburg']);
        return null;
      } catch (caught) {
        return caught;
      }
    })();

    expect(error).toBeInstanceOf(CitySlugCollisionError);
    const collision = error as CitySlugCollisionError;
    expect(collision.publicSlug).toBe('saint-petersburg');
    expect(collision.cmsSlugs).toEqual(['saint-petersburg', 'saint_petersburg']);
  });

  it('повтор одного и того же CMS-slug-а коллизией не считается', () => {
    const index = citySlugIndex(['moscow', 'moscow']);
    expect(index.size).toBe(1);
    expect(index.get('moscow')).toBe('moscow');
  });
});

describe('список публичных адресов городов', () => {
  it('собирает уникальные публичные slug-и', () => {
    const slugs = uniquePublicCitySlugs([{ slug: 'moscow' }, { slug: 'yekaterinburg' }, { slug: 'moscow' }]);
    expect(slugs).toEqual(['moscow', 'ekaterinburg']);
  });

  it('дубль двух форм одного города в адресах не повторяется', () => {
    const slugs = uniquePublicCitySlugs([{ slug: 'saint_petersburg' }, { slug: 'saint-petersburg' }]);
    expect(slugs).toEqual(['saint-petersburg']);
  });
});
