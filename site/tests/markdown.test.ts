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
});
