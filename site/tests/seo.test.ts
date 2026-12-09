import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  blogPostJsonLd,
  canonicalLinkUrl,
  canonicalPath,
  jsonLdHasContent,
  sanitizeJsonLd,
  withoutJsonLdType,
} from '../src/lib/seo';

const SITE_URL = 'https://za-rulem.org';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('canonical из CMS', () => {
  it('возвращает путь из CMS, когда значение задано, а не маршрут', () => {
    expect(canonicalPath('/moscow', 'https://za-rulem.org/cities/moscow')).toBe('/cities/moscow');
    expect(canonicalPath('/voronezh/ceny-na-benzin/tatneft', 'https://za-rulem.org/toplivnye-karty/tatneft')).toBe(
      '/toplivnye-karty/tatneft',
    );
  });

  it('нормализует значение CMS: абсолютный URL, хвостовой слэш, query', () => {
    expect(canonicalPath('/moscow/services', 'https://za-rulem.org/moscow/services/')).toBe('/moscow/services');
    expect(canonicalPath('/x', '/toplivnye-karty/tatneft/')).toBe('/toplivnye-karty/tatneft');
    expect(canonicalPath('/x', 'https://za-rulem.org/toplivnye-karty/tatneft?utm_source=test')).toBe(
      '/toplivnye-karty/tatneft',
    );
  });

  it('без CMS-значения отдаёт маршрут без завершающего слэша', () => {
    expect(canonicalPath('/blog/')).toBe('/blog');
    expect(canonicalPath('/')).toBe('/');
    expect(canonicalPath('/blog', null)).toBe('/blog');
    expect(canonicalPath('/blog', '  ')).toBe('/blog');
  });

  it('расхождение CMS-значения с маршрутом не пишет предупреждений в лог', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(canonicalPath('/moscow/ceny-na-benzin/lukoil', 'https://za-rulem.org/toplivnye-karty/lukoil')).toBe(
      '/toplivnye-karty/lukoil',
    );
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('canonical в <head>', () => {
  it('строится от адреса страницы на своём домене', () => {
    expect(canonicalLinkUrl('/moscow', SITE_URL)).toBe('https://za-rulem.org/moscow');
  });

  it('у 404 canonical нет', () => {
    expect(canonicalLinkUrl(null, SITE_URL)).toBeNull();
  });
});

describe('JSON-LD без адресов CMS', () => {
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AutomotiveBusiness',
        '@id': 'https://za-rulem.org/cities/moscow#business',
        url: 'https://za-rulem.org/cities/moscow',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, item: 'https://za-rulem.org/docs/about' },
          { '@type': 'ListItem', position: 2, item: 'https://za-rulem.org/posts/kak-prikurit' },
          { '@type': 'ListItem', position: 3, item: 'https://za-rulem.org/categories/toplivo' },
        ],
      },
    ],
  };

  it('заменяет адреса `/cities/`, `/docs/`, `/posts/` и `/categories/` адресом страницы', () => {
    const cleaned = sanitizeJsonLd(schema, '/moscow', SITE_URL);
    const json = JSON.stringify(cleaned);
    expect(json).not.toMatch(/\/(cities|docs|posts|categories)\//);
    expect(json).toContain('"url":"https://za-rulem.org/moscow"');
    expect(json).toContain('"@id":"https://za-rulem.org/moscow#business"');
  });

  it('не трогает адреса сайта и чужие домены', () => {
    const cleaned = sanitizeJsonLd(
      {
        '@type': 'Service',
        url: 'https://za-rulem.org/moscow/services',
        sameAs: 'https://example.com/cities/moscow',
      },
      '/moscow',
      SITE_URL,
    );
    expect(cleaned['url']).toBe('https://za-rulem.org/moscow/services');
    expect(cleaned['sameAs']).toBe('https://example.com/cities/moscow');
  });

  it('убирает крошки CMS и оставляет остальную разметку', () => {
    const cleaned = withoutJsonLdType(schema, 'BreadcrumbList');
    expect(cleaned).not.toBeNull();
    expect(JSON.stringify(cleaned)).not.toContain('BreadcrumbList');
    expect(JSON.stringify(cleaned)).toContain('AutomotiveBusiness');
  });

  it('разметка только из крошек CMS не выводится', () => {
    const breadcrumbOnly = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [{ '@type': 'ListItem', position: 1, item: 'https://za-rulem.org/cities/moscow' }],
    };
    expect(withoutJsonLdType(breadcrumbOnly, 'BreadcrumbList')).toBeNull();
    expect(jsonLdHasContent({ '@context': 'https://schema.org', '@graph': [] })).toBe(false);
  });
});


describe('разметка поста блога', () => {
  it('меняет Article на BlogPosting внутри @graph, остальные узлы не трогает', () => {
    const schema = blogPostJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Article', headline: 'Пост', url: 'https://za-rulem.org/blog/akb/post' },
        { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: '?' }] },
      ],
    });

    expect(schema).toEqual({
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'BlogPosting', headline: 'Пост', url: 'https://za-rulem.org/blog/akb/post' },
        { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: '?' }] },
      ],
    });
  });

  it('не трогает другие типы верхнего уровня', () => {
    expect(blogPostJsonLd({ '@type': 'WebPage', name: 'Страница' })).toEqual({
      '@type': 'WebPage',
      name: 'Страница',
    });
  });
});
