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

describe('типографика поста: подсветка, иллюстрации, цитата', () => {
  it('==текст== становится маркером mark', () => {
    expect(renderMarkdown('Цена ==до 30%== ниже')).toContain('<mark class="prose-mark">до 30%</mark>');
  });

  it('незакрытый или пустой маркер остаётся текстом', () => {
    const html = renderMarkdown('Цена ==до 30% ниже') ?? '';
    expect(html).not.toContain('<mark');
    expect(html).toContain('==до 30% ниже');
  });

  it('абзац из одного изображения становится figure с подписью из title', () => {
    const html = renderMarkdown('![Заправка](zapravka.png "Колонка на трассе М-4")') ?? '';
    expect(html).toContain('<figure class="prose-figure prose-bleed">');
    expect(html).toContain('<figcaption>Колонка на трассе М-4</figcaption>');
    expect(html).toContain('alt="Заправка"');
    expect(html).toContain('src="zapravka.png"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
    expect(html).toContain('width="1200"');
    expect(html).not.toContain('<p>');
  });

  it('изображение без title — figure без подписи', () => {
    const html = renderMarkdown('![Заправка](zapravka.png)') ?? '';
    expect(html).toContain('<figure class="prose-figure prose-bleed">');
    expect(html).not.toContain('<figcaption>');
  });

  it('картинка внутри абзаца с текстом остаётся в абзаце', () => {
    const html = renderMarkdown('Схема заправки ![a](x.png) ниже') ?? '';
    expect(html).not.toContain('<figure');
    expect(html).toContain('<p>');
  });

  it('цитата становится карточкой, текст цитаты не переписывается', () => {
    const html = renderMarkdown('> Держите дистанцию 50 метров.\n\nДальше обычный текст.') ?? '';
    expect(html).toContain('<blockquote class="prose-quote">');
    expect(html).toContain('Держите дистанцию 50 метров.');
  });

  it('абзац с тире в конце цитаты — источник', () => {
    const html = renderMarkdown('> Держите дистанцию 50 метров.\n>\n> — ПДД, п. 10.1') ?? '';
    expect(html).toContain('class="prose-quote__source"');
    expect(html).toContain('— ПДД, п. 10.1');
  });

  it('таблица получает карточку-обёртку для радиуса', () => {
    const html = renderMarkdown('| Топливо | Цена |\n| --- | --- |\n| АИ-95 | 60 |') ?? '';
    expect(html).toContain('<div class="prose-table">');
    expect(html).toContain('<table>');
  });

  it('сырой HTML в подписи и тексте остаётся экранированным', () => {
    const html = renderMarkdown('![<b>a</b>](x.png "<script>alert(1)</script>")') ?? '';
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<b>');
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
