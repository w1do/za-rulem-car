import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import LinkGrid from '../src/components/pages/LinkGrid.astro';
import { serviceIcon } from '../src/lib/links';
import type { LinkItem } from '../src/lib/links';

/**
 * Компактная карточка сетки ссылок: иконка в плашке, заголовок и стрелка в
 * строке `.link-card__top`, под ними пояснение. Тест держит разметку, вид без
 * иконки и без пояснения, пластику на токенах карточки и обещания движения.
 */
const COMPONENT = fileURLToPath(new URL('../src/components/pages/LinkGrid.astro', import.meta.url));
const SOURCE = readFileSync(COMPONENT, 'utf8');

async function render(items: readonly LinkItem[]): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(LinkGrid, { props: { items } });
}

describe('компактная карточка ссылки', () => {
  it('держит иконку в плашке, заголовок, пояснение и стрелку', async () => {
    const html = await render([
      {
        href: '/moscow/services/tehpomosch',
        label: 'Все услуги',
        note: 'Техпомощь на дороге',
        icon: 'wrench',
      },
    ]);

    expect(html).toContain('link-card__top');
    expect(html).toContain('link-card__title');
    expect(html).toContain('Все услуги');
    expect(html).toContain('icon--plate');
    expect(html).toContain('icon--plate-soft');
    expect(html).toContain('link-card__note');
    expect(html).toContain('Техпомощь на дороге');
    expect(html).toContain('link-card__arrow');
    expect(html).toContain('aria-hidden="true"');
  });

  it('без иконки оставляет заголовок со стрелкой', async () => {
    const html = await render([
      { href: '/moscow/toplivnye-karty', label: 'Топливная карта', note: null },
    ]);

    expect(html).toContain('link-card__title');
    expect(html).toContain('link-card__arrow');
    expect(html).not.toContain('icon--plate');
  });

  it('без пояснения не рисует строку с пояснением', async () => {
    const html = await render([
      { href: '/goroda', label: 'Все города', note: null, icon: 'map-pin' },
    ]);

    expect(html).not.toContain('link-card__note');
  });

  it('карточка без иллюстраций: только разметка ссылки', async () => {
    const html = await render([
      { href: '/moscow', label: 'Москва', note: null, icon: 'map-pin' },
    ]);

    expect(html).not.toContain('<img');
  });
});

describe('пластика карточки', () => {
  it('собирается из токенов карточки на сетке', () => {
    const block = /\.link-card \{([\s\S]*?)\n {2}\}/u.exec(SOURCE)?.[1];

    expect(block).toBeDefined();
    expect(block).toContain('display: grid');
    expect(block).toContain('gap: var(--space-3)');
    expect(block).toContain('padding: var(--space-4)');
    expect(block).toContain('background: var(--color-surface)');
    expect(block).toContain('border: 1px solid var(--color-border)');
    expect(block).toContain('border-radius: var(--card-radius)');
    expect(block).toContain('box-shadow: var(--card-shadow)');
    expect(block).toContain('block-size: 100%');
  });

  it('hover и :focus-visible дают подъём, тень и акцентный бордер', () => {
    const block = /\.link-card:hover,\s*\.link-card:focus-visible \{([\s\S]*?)\n {2}\}/u.exec(
      SOURCE,
    )?.[1];

    expect(block).toBeDefined();
    expect(block).toContain('border-color: var(--color-accent)');
    expect(block).toContain('box-shadow: var(--card-shadow-hover)');
    expect(block).toContain('transform: translateY(-2px)');
  });

  it('заголовок в строке с иконкой и стрелкой, пояснение клампится в три строки', () => {
    const top = /\.link-card__top \{([\s\S]*?)\n {2}\}/u.exec(SOURCE)?.[1];

    expect(top).toBeDefined();
    expect(top).toContain('display: flex');
    expect(top).toContain('gap: var(--space-3)');
    expect(SOURCE).toMatch(/\.link-card__note \{[\s\S]*?-webkit-line-clamp: 3;/u);
  });

  it('при уменьшении движения трансформации отключаются', () => {
    const block = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n {2}\}/u.exec(SOURCE)?.[1];

    expect(block).toBeDefined();
    expect(block).toContain('transform: none');
    expect(block).toContain('.link-card:hover');
    expect(block).toContain('.link-card__arrow');
    expect(block).not.toContain('scale');
  });
});

describe('иконки услуг в карточках', () => {
  it('берутся по slug, у незнакомой услуги — по ветке', () => {
    expect(serviceIcon('avtoelektrik', 'tehpomosch')).toBe('plug');
    expect(serviceIcon('podvoz-benzina', 'toplivo')).toBe('canister');
    expect(serviceIcon('neizvestnaya-usluga', 'tehpomosch')).toBe('wrench');
    expect(serviceIcon('neizvestnaya-usluga', 'toplivo')).toBe('canister');
    expect(serviceIcon('neizvestnaya-usluga', null)).toBe('wrench');
  });
});
