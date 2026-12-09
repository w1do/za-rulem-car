import { describe, expect, it } from 'vitest';
import { renderMarkdown } from '../src/lib/markdown';

describe('markdown из CMS', () => {
  it('рендерит разметку блоков', () => {
    expect(renderMarkdown('## Раздел\n\nТекст')).toContain('<h2>Раздел</h2>');
  });

  it('экранирует сырой HTML вместо исполнения', () => {
    const html = renderMarkdown('<script>alert(1)</script>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('пустой текст — null', () => {
    expect(renderMarkdown(null)).toBeNull();
    expect(renderMarkdown('   ')).toBeNull();
  });

  it('по умолчанию голые пути не превращаются в ссылки', () => {
    const html = renderMarkdown('Помощь — /moscow/services/tehpomosch.');
    expect(html).not.toContain('<a href');
    expect(html).toContain('/moscow/services/tehpomosch');
  });
});

describe('страховка рендера: голые внутренние пути под флагом', () => {
  const options = { autoLinkPaths: true };

  it('внутренний путь из реестра маршрутов становится ссылкой', () => {
    const html = renderMarkdown('Услуги — /moscow/services/tehpomosch, трассы — /route.', options);
    expect(html).toContain('<a href="/moscow/services/tehpomosch">/moscow/services/tehpomosch</a>');
    expect(html).toContain('<a href="/route">/route</a>');
  });

  it('оформленную markdown-ссылку повторно не оборачивает', () => {
    const html = renderMarkdown('Смотрите [техпомощь](/moscow/services/tehpomosch).', options) ?? '';
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).toContain('href="/moscow/services/tehpomosch"');
  });

  it('адрес с протоколом остаётся текстом', () => {
    const html = renderMarkdown('Сайт: https://za-rulem.org/blog и /blog.', options);
    expect(html).not.toContain('href="https://za-rulem.org/blog"');
    expect(html).toContain('<a href="/blog">/blog</a>');
  });

  it('код в блоках и в строках не линкуется', () => {
    const html = renderMarkdown('```\ncurl /moscow/services\n```\n\nЗатем `/blog` в тексте.', options);
    expect(html).toContain('<pre><code>curl /moscow/services');
    expect(html).toContain('<code>/blog</code>');
    expect(html).not.toContain('<a href');
  });
});
