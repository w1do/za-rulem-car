import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Faq from '../src/components/ui/Faq.astro';
import Icon from '../src/components/ui/Icon.astro';
import SectionTitle from '../src/components/ui/SectionTitle.astro';
import SeoText from '../src/components/ui/SeoText.astro';
import { selectFaqItems, splitSlugList } from '../src/lib/faq-items';
import type { FaqItem } from '../src/lib/faq-items';
import type { FaqItemEntry } from '../src/lib/cms/collections';
import { parseSeoBlocks } from '../src/lib/seo-text';
import { makeEntry } from './fixtures/cms';

/**
 * FAQ и SEO-текст: отбор вопросов по странице, городу и категории с добором
 * общих записей, аккордеон на нативных `details/summary`, пустое состояние и
 * типизированные блоки SEO-текста из трёх источников. Плюс контракт шапки
 * секции и токенов объёма (радиусы 8–10 px, многослойные тени, паттерны).
 */
const GLOBAL_CSS = fileURLToPath(new URL('../src/styles/global.css', import.meta.url));

async function render(
  Component: Parameters<AstroContainer['renderToString']>[0],
  options: Parameters<AstroContainer['renderToString']>[1] = {},
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Component, options);
}

function faqEntry(
  slug: string,
  values: Partial<FaqItemEntry['values']> = {},
): FaqItemEntry {
  return makeEntry('faq-items', slug, { question: `Вопрос ${slug}`, answer: `Ответ ${slug}`, ...values });
}

const ITEMS: readonly FaqItem[] = [
  {
    question: 'Сколько ждать мастера?',
    answer: 'В городе обычно 20–40 минут.',
    shortAnswer: null,
    category: 'Техпомощь',
    sort: 10,
    sourceUrl: null,
    pages: [],
    cities: [],
  },
  {
    question: 'Как оплатить?',
    answer: 'После работ.',
    shortAnswer: 'После работ.',
    category: null,
    sort: 20,
    sourceUrl: null,
    pages: [],
    cities: [],
  },
];

describe('faq-items: отбор и группировка', () => {
  it('списки slug-ов разбираются без регистра и пустых значений', () => {
    expect(splitSlugList(' Moscow, kazan ,,')).toEqual(['moscow', 'kazan']);
    expect(splitSlugList(null)).toEqual([]);
  });

  it('совпадение по слагу и городу плюс общие записи', () => {
    const entries = [
      faqEntry('page', { pages: 'moscow', cities: 'moscow', sort: 1 }),
      faqEntry('other', { pages: 'kazan', sort: 2 }),
      faqEntry('common', { sort: 3 }),
    ];
    const groups = selectFaqItems(entries, { slug: 'moscow', city: 'moscow' });
    const questions = groups.flatMap((group) => group.items.map((item) => item.question));

    expect(questions).toHaveLength(2);
    expect(questions).toContain('Вопрос page');
    expect(questions).toContain('Вопрос common');
    expect(questions).not.toContain('Вопрос other');
  });

  it('запись с городом не попадает в набор другого города', () => {
    const entries = [faqEntry('kazan', { cities: 'kazan' })];
    expect(selectFaqItems(entries, { city: 'moscow' })).toEqual([]);
  });

  it('категория оставляет свои записи и общие, а чужие отбрасывает', () => {
    const entries = [
      faqEntry('tech', { category: 'Техпомощь' }),
      faqEntry('fuel', { category: 'Топливо' }),
      faqEntry('common'),
    ];
    const groups = selectFaqItems(entries, { category: 'Техпомощь' });
    const questions = groups.flatMap((group) => group.items.map((item) => item.question));

    expect(questions).toEqual(['Вопрос tech', 'Вопрос common']);
  });

  it('неопубликованная и неполная запись в набор не попадают', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const entries = [
        faqEntry('draft', { is_published: false }),
        faqEntry('no-answer', { answer: null }),
      ];
      expect(selectFaqItems(entries)).toEqual([]);
      expect(warn).toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it('категории идут в редакционном порядке: доставка → техпомощь → цены → очереди', () => {
    // `sort` у всех категорий одинаковый, как в CMS: порядок задаёт сам список сайта.
    const entries = [
      faqEntry('queue', { category: 'Очереди на АЗС', sort: 10 }),
      faqEntry('price', { category: 'Цены на топливо', sort: 10 }),
      faqEntry('tech', { category: 'Техпомощь на дороге', sort: 10 }),
      faqEntry('fuel', { category: 'Доставка топлива', sort: 10 }),
      faqEntry('other', { category: 'Прочее', sort: 5 }),
      faqEntry('common', { sort: 1 }),
    ];

    expect(selectFaqItems(entries).map((group) => group.category)).toEqual([
      'Доставка топлива',
      'Техпомощь на дороге',
      'Цены на топливо',
      'Очереди на АЗС',
      'Прочее',
      null,
    ]);
  });

  it('сортировка по sort, общие категории в конце', () => {
    const entries = [
      faqEntry('common', { sort: 1 }),
      faqEntry('b', { category: 'Топливо', sort: 5 }),
      faqEntry('a', { category: 'Техпомощь', sort: 2 }),
    ];
    const groups = selectFaqItems(entries);

    expect(groups.map((group) => group.category)).toEqual(['Техпомощь', 'Топливо', null]);
  });
});

describe('Faq', () => {
  it('две колонки, категории и ответы в DOM до раскрытия', async () => {
    const html = await render(Faq, {
      props: {
        items: ITEMS,
        title: 'Вопросы',
        blocks: [{ type: 'paragraph', text: 'Короткий SEO-текст' }],
      },
    });

    expect(html).toContain('faq__intro');
    expect(html).toContain('faq-group__title');
    expect(html).toContain('Техпомощь');
    expect(html).toContain('Короткий SEO-текст');
    expect(html).toContain('<details');
    expect(html).toContain('<summary');
    expect(html).toContain('В городе обычно 20–40 минут.');
    expect(html.match(/<details/gu)).toHaveLength(2);
  });

  it('пустой набор даёт текстовое состояние вместо аккордеона', async () => {
    const html = await render(Faq, { props: { entries: [] } });

    expect(html).toContain('faq--empty');
    expect(html).toContain('faq__empty-text');
    expect(html).not.toContain('<details');
  });

  it('без левой колонки аккордеон занимает всю ширину', async () => {
    const html = await render(Faq, { props: { items: ITEMS } });

    expect(html).toContain('faq--solo');
    expect(html).not.toContain('faq__intro');
  });

  it('маркер аккордеона декоративный, скрипт — прогрессивное улучшение', async () => {
    const source = readFileSync(
      fileURLToPath(new URL('../src/components/ui/Faq.astro', import.meta.url)),
      'utf8',
    );

    expect(source).toContain('aria-hidden="true"');
    expect(source).toContain('aria-expanded');
    expect(source).toContain('prefers-reduced-motion');
    expect(source).toContain('<details');
    expect(source).toContain('<summary');
  });
});

describe('SEO-текст: блоки', () => {
  it('четыре типа рендерятся из пропса', async () => {
    const html = await render(SeoText, {
      props: {
        blocks: [
          { type: 'heading', text: 'Заголовок', level: 3 },
          { type: 'paragraph', text: 'Абзац', lead: true },
          { type: 'list', items: ['Первый', 'Второй'] },
          { type: 'callout', text: 'Совет', title: 'Важно' },
        ],
      },
    });

    expect(html).toContain('<h3');
    expect(html).toContain('seo-text__paragraph--lead');
    expect(html).toContain('<ul');
    expect(html).toContain('Первый');
    expect(html).toContain('seo-text__callout');
    expect(html).toContain('Важно');
  });

  it('JSON-строка и запись CMS дают тот же набор блоков', () => {
    const fromJson = parseSeoBlocks(JSON.stringify([{ type: 'paragraph', text: 'Текст' }]));
    const fromCms = parseSeoBlocks({ values: { blocks: [{ type: 'paragraph', text: 'Текст' }] } });

    expect(fromJson).toEqual([{ type: 'paragraph', text: 'Текст', lead: false }]);
    expect(fromCms).toEqual(fromJson);
  });

  it('неизвестный тип пропускается с предупреждением, остальное выводится', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const blocks = [
        { type: 'quote', text: 'Чужой тип' },
        { type: 'paragraph', text: 'Остался' },
      ];
      const parsed = parseSeoBlocks(blocks);
      const html = await render(SeoText, { props: { blocks } });

      expect(parsed).toHaveLength(1);
      expect(warn).toHaveBeenCalled();
      expect(html).not.toContain('Чужой тип');
      expect(html).toContain('Остался');
    } finally {
      warn.mockRestore();
    }
  });

  it('слот работает как третий источник текста', async () => {
    const html = await render(SeoText, {
      props: {},
      slots: { default: '<p class="manual">Ручной текст</p>' },
    });

    expect(html).toContain('seo-text__slot');
    expect(html).toContain('Ручной текст');
  });
});

describe('SectionTitle', () => {
  it('двухтонный h2 сохраняет заголовок CMS и имена классов секции', async () => {
    const html = await render(SectionTitle, {
      props: {
        prefix: 'cities-block',
        title: 'Города где мы работаем',
        eyebrow: 'География',
        subtitle: 'Список городов',
      },
    });

    expect(html).toContain('class="cities-block__title-lead"');
    expect(html).toContain('class="cities-block__title-tail"');
    expect(html).toContain('ruler');
    expect(html).toContain('mono-label');
    const heading = /<h2[^>]*>([\s\S]*?)<\/h2>/u.exec(html)?.[1] ?? '';
    expect(heading.replace(/<[^>]*>/gu, '').replace(/\s+/gu, ' ').trim()).toBe('Города где мы работаем');
  });

  it('декор-паттерн и слот иллюстрации включаются по пропсам', async () => {
    const html = await render(SectionTitle, {
      props: { title: 'Заголовок', decor: 'dots', prefix: 'demo' },
      slots: { illustration: '<span class="demo-illo">иллюстрация</span>' },
    });

    expect(html).toContain('section-pattern--dots');
    expect(html).toContain('section-title--with-illustration');
    expect(html).toContain('demo-illo');
  });
});

describe('Icon в плашке', () => {
  it('по умолчанию — обычная иконка 24×24 с единым штрихом', async () => {
    const html = await render(Icon, { props: { name: 'wrench' } });

    expect(html).toContain('width="24"');
    expect(html).toContain('stroke-width="1.5"');
    expect(html).not.toContain('icon--plate');
  });

  it('plate даёт квадрат 40×40 и тон плашки', async () => {
    const html = await render(Icon, { props: { name: 'wrench', plate: true, plateTone: 'accent' } });

    expect(html).toContain('width="40"');
    expect(html).toContain('height="40"');
    expect(html).toContain('icon--plate');
    expect(html).toContain('icon--plate-accent');
    expect(html).toContain('stroke-width="1.5"');
  });
});

describe('токены объёма', () => {
  const css = readFileSync(GLOBAL_CSS, 'utf8');

  it('радиусы карточек 8–10 px', () => {
    expect(css).toContain('--radius-sm: 8px;');
    expect(css).toContain('--radius-md: 10px;');
    expect(css).toContain('--radius-lg: 10px;');
    expect(css).toContain('--card-radius: var(--radius-lg);');
  });

  it('тень карточки многослойная, есть состояние hover и focus', () => {
    const shadow = /--card-shadow:([\s\S]*?);/u.exec(css)?.[1] ?? '';
    expect(shadow.match(/rgb\(25 25 25/gu)?.length ?? 0).toBeGreaterThanOrEqual(3);
    expect(css).toContain('--card-shadow-hover:');
    expect(css).toContain('--card-shadow-focus:');
    expect(css).toContain('--card-border-hover: var(--color-accent);');
  });

  it('паттерны и полосы объявлены токенами', () => {
    expect(css).toContain('--pattern-grid:');
    expect(css).toContain('--pattern-dots:');
    expect(css).toContain('--pattern-grid-size:');
    expect(css).toContain('--gradient-band:');
    expect(css).toContain('--border-hairline: 1px solid var(--card-border);');
    expect(css).toContain('.section-pattern::before');
    expect(css).toContain('.section-band__line');
  });
});
