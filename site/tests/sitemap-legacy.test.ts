import { describe, expect, it } from 'vitest';
import { emptySiteContent } from '../src/lib/cms/content';
import type { Page } from '../src/lib/cms/types';
import { collectSitemapEntries } from '../src/lib/sitemap';
import { makeCity } from './fixtures/cms';

const SITE_URL = 'https://za-rulem.org';

function content() {
  return {
    ...emptySiteContent(),
    cities: [makeCity('moscow', 'Москва', 13_010_112)],
  };
}

function page(slug: string, status: string, extra: Partial<Page> = {}): Page {
  return {
    id: 1,
    title: slug,
    slug,
    body: 'текст',
    locale: 'ru',
    status,
    published_at: '2026-12-08T09:00:00+00:00',
    is_index: true,
    path: `/${slug}`,
    url: null,
    seo: null,
    ...extra,
  };
}

describe('sitemap перенесённых разделов', () => {
  const locations = collectSitemapEntries(content(), SITE_URL).map((item) => item.loc);

  it('включает новые хабы', () => {
    expect(locations).toEqual(
      expect.arrayContaining([
        `${SITE_URL}/queue`,
        `${SITE_URL}/drivers`,
        `${SITE_URL}/avtopomoshch`,
        `${SITE_URL}/azs`,
        `${SITE_URL}/chats`,
        `${SITE_URL}/chat`,
        `${SITE_URL}/calculator`,
        `${SITE_URL}/contacts`,
      ]),
    );
  });

  it('включает городские разделы чатов', () => {
    expect(locations).toEqual(
      expect.arrayContaining([
        `${SITE_URL}/moscow/chat-voditeley`,
        `${SITE_URL}/moscow/chat-voditeley/ai92`,
        `${SITE_URL}/moscow/chat-voditeley/dt`,
      ]),
    );
  });

  it('очереди города ставит в карту только по реестру старых адресов', () => {
    // У Москвы адреса `/{city}/ochered-na-azs` на старом сайте не было.
    expect(locations).not.toContain(`${SITE_URL}/moscow/ochered-na-azs`);
    const withRegistered = collectSitemapEntries(
      {
        ...content(),
        cities: [makeCity('moscow', 'Москва', 13_010_112), makeCity('arkhangelsk', 'Архангельск', 344_000)],
      },
      SITE_URL,
    ).map((item) => item.loc);
    expect(withRegistered).toContain(`${SITE_URL}/arkhangelsk/ochered-na-azs`);
  });

  it('не включает рейтинги АЗС: они в noindex', () => {
    for (const loc of [
      `${SITE_URL}/moscow/azs/deshevye-zapravki`,
      `${SITE_URL}/moscow/azs/dorogie-zapravki`,
    ]) {
      expect(locations, loc).not.toContain(loc);
    }
  });

  it('не включает адреса с canonical на другой странице и адреса из 301', () => {
    for (const loc of [
      `${SITE_URL}/moscow/queue`,
      `${SITE_URL}/moscow/calculator`,
      `${SITE_URL}/moscow/azs`,
      `${SITE_URL}/moscow/about`,
    ]) {
      expect(locations, loc).not.toContain(loc);
    }
  });

  it('берёт информационные страницы из CMS только после публикации', () => {
    const withPages = collectSitemapEntries(content(), SITE_URL, [
      page('about', 'published'),
      page('privacy-policy', 'draft'),
      page('terms', 'draft'),
    ]).map((item) => item.loc);

    expect(withPages).toContain(`${SITE_URL}/about`);
    expect(withPages).not.toContain(`${SITE_URL}/privacy-policy`);
    expect(withPages).not.toContain(`${SITE_URL}/terms`);
  });

  it('не включает профили водителей', () => {
    expect(locations.some((loc) => loc.startsWith(`${SITE_URL}/drivers/`))).toBe(false);
  });
});
