import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetCmsClient } from '../src/lib/cms';
import { faqGroupsFor } from '../src/lib/faq-items';
import { AVTOPOMOSHCH_FAQ } from '../src/components/pages/legacyFaq';
import AvtopomoshchPage from '../src/pages/avtopomoshch.astro';
import CenyNaBenzinPage from '../src/pages/ceny-na-benzin.astro';
import ChatsPage from '../src/pages/chats.astro';
import DriversPage from '../src/pages/drivers/index.astro';
import HomePage from '../src/pages/index.astro';
import { json, renderPage, routeFetch } from './helpers/api-page';
import type { PageFetch } from './helpers/api-page';
import { makeEntry } from './fixtures/cms';

/**
 * FAQ на боевых страницах: компонент `Faq` стоит вместо прежнего списка, вопросы
 * берутся из `faq-items` по слагу страницы, а до наполнения коллекции — из
 * старого набора. Видимые вопросы и `FAQPage` собираются из одного набора.
 */
const CMS_QUESTION = 'Сколько ехать до места поломки в Тюмени?';
const LEGACY_QUESTION = AVTOPOMOSHCH_FAQ[0]?.question ?? '';
const CMS_ANSWER = 'Мастер выезжает сразу после подтверждения заявки на карте.';

function faqItemEntry(pages: string): unknown {
  return makeEntry('faq-items', 'sroki-vyezda', {
    question: CMS_QUESTION,
    answer: CMS_ANSWER,
    category: 'Техпомощь',
    sort: 1,
    pages,
    is_published: true,
  });
}

/** Запись `faq-items` в форме боевой CMS: категория, `pages`, `sort`. */
function pageFaq(
  slug: string,
  category: string | null,
  sort: number,
  question: string,
  pages: string | null,
): unknown {
  return makeEntry('faq-items', slug, {
    question,
    answer: `Ответ: ${question}`,
    category,
    sort,
    pages,
    is_published: true,
  });
}

/**
 * Набор как в CMS: по вопросу каждой категории с одинаковым `sort` — порядок
 * групп задаёт сайт, а не `sort` — плюс общая запись без `pages`.
 */
function mixedFaq(pages: string): readonly unknown[] {
  return [
    pageFaq('queue-q', 'Очереди на АЗС', 10, 'Вопрос про очередь', pages),
    pageFaq('price-q', 'Цены на топливо', 10, 'Вопрос про цены', pages),
    pageFaq('tech-q', 'Техпомощь на дороге', 10, 'Вопрос про техпомощь', pages),
    pageFaq('fuel-q', 'Доставка топлива', 10, 'Вопрос про доставку', pages),
    pageFaq('common-q', null, 90, 'Общий вопрос', null),
  ];
}

/** Мок CMS: коллекция `faq-items` с одной записью или пустая. */
function cms(faqItems: readonly unknown[]): PageFetch {
  return routeFetch({
    '/api/v1/content/collections/faq-items/entries': () =>
      json({
        data: faqItems,
        meta: { current_page: 1, last_page: 1, total: faqItems.length },
      }),
  });
}

async function renderAvtopomoshch(faqItems: readonly unknown[]): Promise<string> {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    resetCmsClient();
    return await renderPage(AvtopomoshchPage, {
      url: 'https://za-rulem.org/avtopomoshch',
      cmsBaseUrl: 'http://cms.test',
      fetch: cms(faqItems),
    });
  } finally {
    warn.mockRestore();
  }
}

/** Вопросы из разметки FAQPage: имя вопроса в Schema.org. */
function jsonLdQuestions(html: string): readonly string[] {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gu)];
  const questions: string[] = [];
  for (const [, body = ''] of blocks) {
    const parsed: unknown = JSON.parse(body);
    const graph = Array.isArray(parsed) ? parsed : [parsed];
    for (const node of graph) {
      if (typeof node !== 'object' || node === null) continue;
      if ((node as { '@type'?: unknown })['@type'] !== 'FAQPage') continue;
      const entities = (node as { mainEntity?: unknown }).mainEntity;
      if (!Array.isArray(entities)) continue;
      for (const entity of entities) {
        const name = (entity as { name?: unknown }).name;
        if (typeof name === 'string') questions.push(name);
      }
    }
  }
  return questions;
}

afterEach(() => {
  resetCmsClient();
});

describe('Faq на боевых страницах', () => {
  it('вопросы коллекции faq-items заменяют старый набор страницы', async () => {
    const html = await renderAvtopomoshch([faqItemEntry('avtopomoshch')]);

    expect(html).toContain(CMS_QUESTION);
    expect(html).toContain(CMS_ANSWER);
    expect(html, 'старый вопрос в CMS-наборе не дублируется').not.toContain(LEGACY_QUESTION);
  });

  it('пустая коллекция не ломает страницу: показываются вопросы старого набора', async () => {
    const html = await renderAvtopomoshch([]);

    expect(html).toContain('class="faq');
    expect(html).toContain(LEGACY_QUESTION);
    expect(html, 'пустого состояния на боевой странице нет').not.toContain('faq__empty-text');
  });

  it('левая колонка FAQ получает иллюстрацию склада', async () => {
    for (const faqItems of [[faqItemEntry('avtopomoshch')], []]) {
      const html = await renderAvtopomoshch(faqItems);

      expect(html).toContain('faq__intro');
      expect(html).toContain('/media/ill-support-chat.svg');
      expect(html).toContain('Оператор поддержки отвечает на вопрос водителя');
    }
  });

  it('FAQPage повторяет видимые вопросы, а не старый набор', async () => {
    const html = await renderAvtopomoshch([faqItemEntry('avtopomoshch')]);
    const questions = jsonLdQuestions(html);

    expect(questions).toEqual([CMS_QUESTION]);
    expect(html.match(/class="faq-item"/gu)).toHaveLength(questions.length);
  });

  it('запись для другой страницы не выводится, набор добирается старым', async () => {
    const html = await renderAvtopomoshch([faqItemEntry('queue')]);

    expect(html).not.toContain(CMS_QUESTION);
    expect(html).toContain(LEGACY_QUESTION);
    expect(jsonLdQuestions(html)).toHaveLength(AVTOPOMOSHCH_FAQ.length);
  });
});

describe('Faq на странице чатов', () => {
  it('карточки тем получают иконки склада, FAQ — аккордеон', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      resetCmsClient();
      const html = await renderPage(ChatsPage, {
        url: 'https://za-rulem.org/chats',
        cmsBaseUrl: 'http://cms.test',
        fetch: routeFetch({
          '/api/v1/content/cities': () => json({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } }),
          '/api/v1/content/collections/faq-items/entries': () =>
            json({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } }),
        }),
      });

      expect(html).toContain('/media/icon-calculator.svg');
      expect(html).toContain('/media/icon-schedule.svg');
      expect(html).toContain('/media/icon-delivery-truck.svg');
      expect(html).toContain('faq-item__summary');
      expect(jsonLdQuestions(html), 'разметка повторяет видимые вопросы').toEqual(faqQuestions(html));
    } finally {
      warn.mockRestore();
    }
  });
});

/** Заголовки групп в порядке вывода. */
function faqGroupTitles(html: string): readonly string[] {
  return [...html.matchAll(/class="faq-group__title"[^>]*>([^<]*)</gu)].map((match) => match[1] ?? '');
}

/** Видимые вопросы аккордеона. */
function faqQuestions(html: string): readonly string[] {
  return [...html.matchAll(/class="faq-item__question"[^>]*>([^<]*)</gu)].map((match) => match[1] ?? '');
}

async function renderPageWith(
  page: Parameters<typeof renderPage>[0],
  url: string,
  faqItems: readonly unknown[],
): Promise<string> {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    resetCmsClient();
    return await renderPage(page, {
      url,
      cmsBaseUrl: 'http://cms.test',
      apiBaseUrl: 'http://api.test',
      fetch: cms(faqItems),
    });
  } finally {
    warn.mockRestore();
  }
}

describe('порядок групп на боевых страницах', () => {
  it('категории идут доставка → техпомощь → цены → очереди, общие в конце', async () => {
    // В наборе по вопросу каждой категории с одинаковым `sort`, как в CMS:
    // порядок групп задаёт сайт, одинаковый `sort` их не перемешивает.
    const html = await renderPageWith(DriversPage, 'https://za-rulem.org/drivers', mixedFaq('drivers'));

    expect(faqGroupTitles(html)).toEqual([
      'Доставка топлива',
      'Техпомощь на дороге',
      'Цены на топливо',
      'Очереди на АЗС',
      'Общие вопросы',
    ]);
    expect(faqQuestions(html)).toHaveLength(5);
    expect(jsonLdQuestions(html)).toEqual(faqQuestions(html));
  });

  it('страница берёт свои записи и общие, чужие не выводит', async () => {
    const entries = [
      pageFaq('drivers-q', 'Доставка топлива', 10, 'Вопрос про доставку', 'drivers'),
      pageFaq('queue-q', 'Очереди на АЗС', 10, 'Вопрос про очередь', 'queue'),
      pageFaq('common-q', null, 90, 'Общий вопрос', null),
    ];
    const html = await renderPageWith(DriversPage, 'https://za-rulem.org/drivers', entries);

    expect(faqGroupTitles(html)).toEqual(['Доставка топлива', 'Общие вопросы']);
    expect(faqQuestions(html)).toEqual(['Вопрос про доставку', 'Общий вопрос']);
    expect(jsonLdQuestions(html)).toEqual(faqQuestions(html));
  });
});

describe('SEO-блоки левой колонки FAQ', () => {
  const pages = [
    { page: DriversPage, url: 'https://za-rulem.org/drivers', slug: 'drivers', sample: 'Доставка топлива нужна, когда машина стоит' },
    { page: AvtopomoshchPage, url: 'https://za-rulem.org/avtopomoshch', slug: 'avtopomoshch', sample: 'Техпомощь на дороге — это выезд мастера к машине' },
    { page: CenyNaBenzinPage, url: 'https://za-rulem.org/ceny-na-benzin', slug: 'ceny-na-benzin', sample: 'Цены на бензин я показываю по конкретным заправкам' },
  ] as const;

  it('четыре типа блоков рендерятся на странице рядом с аккордеоном', async () => {
    for (const { page, url, slug, sample } of pages) {
      const html = await renderPageWith(page, url, mixedFaq(slug));

      expect(html, slug).toContain('seo-text__paragraph--lead');
      expect(html, slug).toContain('seo-text__heading');
      expect(html, slug).toContain('seo-text__list');
      expect(html, slug).toContain('seo-text__callout');
      expect(html, slug).toContain(sample);
      expect(html, `${slug}: текст стоит в левой колонке FAQ`).toContain('faq__intro');
    }
  });
});

describe('FAQ главной страницы', () => {
  /** Секция FAQ в плане главной и один вопрос коллекции `faq`; прочее — пусто. */
  function homeCms(): PageFetch {
    const section = makeEntry('home-sections', 'faq', {
      kind: 'faq',
      sort: 10,
      is_published: true,
      subtitle: 'Коротко о помощи на дороге',
    });
    const question = makeEntry('faq', 'skolko-zhdat', {
      question: 'Сколько ждать мастера в Тюмени?',
      answer_short: 'Около 40 минут в городе.',
      is_published: true,
    });
    return async (input) => {
      const path = new URL(String(input)).pathname;
      if (path === '/api/v1/content/collections/home-sections/entries') {
        return json({ data: [section], meta: { current_page: 1, last_page: 1, total: 1 } });
      }
      if (path === '/api/v1/content/collections/faq/entries') {
        return json({ data: [question], meta: { current_page: 1, last_page: 1, total: 1 } });
      }
      return json({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } });
    };
  }

  it('секция FAQ рисует компонент с иллюстрацией, вопросы те же, что в FAQPage', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      resetCmsClient();
      const html = await renderPage(HomePage, {
        url: 'https://za-rulem.org/',
        cmsBaseUrl: 'http://cms.test',
        fetch: homeCms(),
      });

      expect(html).toContain('faq-block__title');
      expect(html).toContain('faq__intro');
      expect(html).toContain('/media/ill-support-chat.svg');
      expect(html).toContain('Сколько ждать мастера в Тюмени?');
      expect(jsonLdQuestions(html)).toEqual(['Сколько ждать мастера в Тюмени?']);
    } finally {
      warn.mockRestore();
    }
  });

  it('записи со слагом index вытесняют коллекцию faq, разметка следует за ними', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      resetCmsClient();
      const html = await renderPage(HomePage, {
        url: 'https://za-rulem.org/',
        cmsBaseUrl: 'http://cms.test',
        fetch: async (input) => {
          const path = new URL(String(input)).pathname;
          if (path === '/api/v1/content/collections/home-sections/entries') {
            return json({
              data: [
                makeEntry('home-sections', 'faq', { kind: 'faq', sort: 10, is_published: true }, 'Частые вопросы'),
              ],
              meta: { current_page: 1, last_page: 1, total: 1 },
            });
          }
          if (path === '/api/v1/content/collections/faq-items/entries') {
            return json({
              data: [pageFaq('index-q', 'Доставка топлива', 10, 'Сколько занимает доставка топлива?', 'index')],
              meta: { current_page: 1, last_page: 1, total: 1 },
            });
          }
          return json({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } });
        },
      });

      expect(faqGroupTitles(html)).toEqual(['Доставка топлива']);
      expect(faqQuestions(html)).toEqual(['Сколько занимает доставка топлива?']);
      expect(jsonLdQuestions(html)).toEqual(faqQuestions(html));
    } finally {
      warn.mockRestore();
    }
  });
});

describe('faqGroupsFor: записи CMS важнее готового набора', () => {
  const entry = makeEntry('faq-items', 'cms', {
    question: 'Вопрос из CMS',
    answer: 'Ответ из CMS',
    pages: 'avtopomoshch',
  });
  const legacy = [{ question: 'Старый вопрос', answer: 'Старый ответ' }];

  it('совпадение по слагу вытесняет старый набор', () => {
    const groups = faqGroupsFor([entry], { slug: 'avtopomoshch' }, legacy);

    expect(groups.flatMap((group) => group.items.map((item) => item.question))).toEqual(['Вопрос из CMS']);
  });

  it('без совпадений остаётся старый набор', () => {
    const groups = faqGroupsFor([entry], { slug: 'queue' }, legacy);

    expect(groups.flatMap((group) => group.items.map((item) => item.question))).toEqual(['Старый вопрос']);
  });

  it('пустая коллекция и пустой запасной набор дают пустое состояние', () => {
    expect(faqGroupsFor([], { slug: 'queue' })).toEqual([]);
  });
});
