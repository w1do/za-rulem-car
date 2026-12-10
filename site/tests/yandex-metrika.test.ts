import { afterEach, describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import YandexMetrika from '../src/components/analytics/YandexMetrika.astro';
import YandexMetrikaNoscript from '../src/components/analytics/YandexMetrikaNoscript.astro';

/**
 * Счётчик Яндекс.Метрики включается только переменной `YANDEX_METRIKA_ID`:
 * с валидным номером в разметке есть загрузка `tag.js` и пиксель `watch/<ID>`,
 * без неё и с мусором — ни строки кода Метрики (номер санитизируется в
 * `site/src/lib/env.ts`).
 */
const COUNTER_ID = '108393118';

async function render(Component: Parameters<AstroContainer['renderToString']>[0]): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Component);
}

async function renderBoth(): Promise<string> {
  return `${await render(YandexMetrika)}${await render(YandexMetrikaNoscript)}`;
}

afterEach(() => {
  delete process.env['YANDEX_METRIKA_ID'];
});

describe('Яндекс.Метрика', () => {
  it('с номером счётчика грузит tag.js и инициализирует его', async () => {
    process.env['YANDEX_METRIKA_ID'] = COUNTER_ID;

    const html = await render(YandexMetrika);

    expect(html).toContain(`https://mc.yandex.ru/metrika/tag.js?id=${COUNTER_ID}`);
    expect(html).toContain(`ym(${COUNTER_ID}, "init"`);
    expect(html).toMatch(/<script(?![^>]*type="module")/u);
    expect(html).toContain('webvisor:true');
    expect(html).toContain('accurateTrackBounce:true');
  });

  it('с номером счётчика рисует noscript-пиксель watch/<ID>', async () => {
    process.env['YANDEX_METRIKA_ID'] = COUNTER_ID;

    const html = await render(YandexMetrikaNoscript);

    expect(html).toContain('<noscript>');
    expect(html).toContain(`https://mc.yandex.ru/watch/${COUNTER_ID}`);
    expect(html).toContain('position:absolute; left:-9999px;');
  });

  it('без переменной кода счётчика нет', async () => {
    const html = await renderBoth();

    expect(html).not.toContain('mc.yandex.ru');
    expect(html).not.toContain('<noscript>');
    expect(html).not.toContain('ym(');
  });

  it('невалидный номер в разметку не попадает', async () => {
    process.env['YANDEX_METRIKA_ID'] = '"><script>alert(1)</script>';

    const html = await renderBoth();

    expect(html).not.toContain('mc.yandex.ru');
    expect(html).not.toContain('alert(1)');
  });

  it('короткий номер (меньше пяти цифр) считается невалидным', async () => {
    process.env['YANDEX_METRIKA_ID'] = '1234';

    const html = await renderBoth();

    expect(html).not.toContain('mc.yandex.ru');
  });
});
