import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Button from '../src/components/ui/Button.astro';
import DecorBackground from '../src/components/ui/DecorBackground.astro';
import FloatingCard from '../src/components/ui/FloatingCard.astro';
import GiantWord from '../src/components/ui/GiantWord.astro';
import MediaMask from '../src/components/ui/MediaMask.astro';
import MonoLabel from '../src/components/ui/MonoLabel.astro';
import RulerDivider from '../src/components/ui/RulerDivider.astro';
import { media } from '../src/lib/media/assets';

type DecorVariant =
  | 'hero-gradient'
  | 'footer-gradient'
  | 'blue-light-03'
  | 'blue-light-08'
  | 'sky-dark-02'
  | 'mesh'
  | 'grid'
  | 'dots'
  | 'tools-scatter';

/**
 * Примитивы редизайна — декоративный слой: он не должен попадать в дерево
 * доступности и в заголовки страницы, а кнопка со стрелкой — терять доступное
 * имя из-за декоративного круга. Тест держит эти обещания на уровне разметки.
 */
const DECOR_VARIANTS: readonly DecorVariant[] = [
  'hero-gradient',
  'footer-gradient',
  'blue-light-03',
  'blue-light-08',
  'sky-dark-02',
  'mesh',
  'grid',
  'dots',
  'tools-scatter',
];

const IMAGE_VARIANTS: readonly DecorVariant[] = [
  'blue-light-03',
  'blue-light-08',
  'sky-dark-02',
  'mesh',
  'grid',
  'tools-scatter',
];

async function render(
  Component: Parameters<AstroContainer['renderToString']>[0],
  options: Parameters<AstroContainer['renderToString']>[1] = {},
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Component, options);
}

function expectNoHeadings(html: string): void {
  expect(html).not.toMatch(/<h[1-6][\s>]/);
}

describe('RulerDivider', () => {
  it('декоративная линейка без текста и заголовков', async () => {
    const html = await render(RulerDivider);

    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('ruler');
    expectNoHeadings(html);
    expect(html.replace(/<[^>]*>/g, '').trim()).toBe('');
  });

  it('inverse даёт отдельный вариант для тёмного фона', async () => {
    const html = await render(RulerDivider, { props: { inverse: true, class: 'between' } });

    expect(html).toContain('ruler--inverse');
    expect(html).toContain('between');
  });
});

describe('GiantWord', () => {
  it('реальный текст, но не заголовок и не в дереве доступности', async () => {
    const html = await render(GiantWord, { props: { text: 'ЗА РУЛЁМ' } });

    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('ЗА РУЛЁМ');
    expectNoHeadings(html);
  });

  it('белый вариант поверх фото', async () => {
    const html = await render(GiantWord, { props: { text: 'ЗА РУЛЁМ', inverse: true } });

    expect(html).toContain('giant-word--inverse');
  });
});

describe('DecorBackground', () => {
  it('все варианты скрыты от вспомогательных технологий и без заголовков', async () => {
    for (const variant of DECOR_VARIANTS) {
      const html = await render(DecorBackground, { props: { variant } });

      expect(html, variant).toContain('aria-hidden="true"');
      expect(html, variant).toContain(`decor-bg--${variant}`);
      expectNoHeadings(html);
    }
  });

  it('паттерны из реестра грузятся лениво и с пустым alt', async () => {
    for (const variant of IMAGE_VARIANTS) {
      const html = await render(DecorBackground, { props: { variant } });

      expect(html, variant).toContain('loading="lazy"');
      expect(html, variant).toContain('decoding="async"');
      expect(html, variant).toContain('alt=""');
    }
  });

  it('градиенты первого экрана и точки рисуются без файла', async () => {
    for (const variant of ['hero-gradient', 'footer-gradient', 'dots'] as const) {
      const html = await render(DecorBackground, { props: { variant } });

      expect(html, variant).not.toContain('<img');
    }
  });
});

describe('Button со стрелкой', () => {
  it('круг декоративный, текст остаётся доступным именем', async () => {
    const html = await render(Button, { props: { variant: 'arrow' } , slots: { default: 'Записаться' } });

    expect(html).toContain('button--arrow');
    expect(html).toContain('Записаться');

    const arrow = /<span class="button__arrow" aria-hidden="true"[^>]*>([\s\S]*?)<\/span>/.exec(html);
    expect(arrow).not.toBeNull();
    // Внутри круга только иконка: собственного текста у него нет
    expect((arrow?.[1] ?? '').replace(/<svg[\s\S]*?<\/svg>/, '').trim()).toBe('');
  });

  it('ссылка-стрелка сохраняет href и тип ссылки', async () => {
    const html = await render(Button, {
      props: { href: '/goroda', variant: 'arrow', size: 'lg' },
      slots: { default: 'Выбрать город' },
    });

    expect(html).toContain('<a href="/goroda"');
    expect(html).toContain('button--lg');
    expect(html).toContain('Выбрать город');
  });

  it('существующие варианты не получают круг', async () => {
    const html = await render(Button, { props: { variant: 'primary' }, slots: { default: 'Заявка' } });

    expect(html).toContain('<button type="button"');
    expect(html).not.toContain('button__arrow');
  });
});

describe('MonoLabel', () => {
  it('метка-«прицел» декоративная, текст и счётчик настоящие', async () => {
    const html = await render(MonoLabel, {
      props: { counter: '/01' },
      slots: { default: 'Наши услуги' },
    });

    expect(html).toContain('mono-label');
    expect(html).toContain('mono-mark--soft');
    expect(html).toContain('Наши услуги');
    expect(html).toContain('/01');
    expect(html).toContain('aria-hidden="true"');
    expectNoHeadings(html);
  });

  it('без метки и в инверсном цвете', async () => {
    const html = await render(MonoLabel, {
      props: { mark: false, tone: 'inverse' },
      slots: { default: 'Почему мы' },
    });

    expect(html).toContain('mono-mark--inverse');
    expect(html).not.toContain('<svg');
  });
});

describe('MediaMask', () => {
  it('три формы маски и картинка из реестра', async () => {
    for (const shape of ['rounded', 'stadium', 'top'] as const) {
      const html = await render(MediaMask, {
        props: { shape, media: media.illustrations.phoneNavigation },
      });

      expect(html, shape).toContain(`media-mask--${shape}`);
      expect(html, shape).toContain('alt="Телефон с маршрутом на карте"');
      expectNoHeadings(html);
    }
  });

  it('без картинки в маску вкладывается слот', async () => {
    const html = await render(MediaMask, { slots: { default: '<p>пусто</p>' } });

    expect(html).toContain('<p>пусто</p>');
    expect(html).not.toContain('<img');
  });
});

describe('FloatingCard', () => {
  it('три тона и привязка к углу родителя', async () => {
    for (const tone of ['accent', 'surface', 'glass'] as const) {
      const html = await render(FloatingCard, {
        props: { tone, position: 'bottom-start' },
        slots: { default: '<p>карточка</p>' },
      });

      expect(html, tone).toContain(`floating-card--${tone}`);
      expect(html, tone).toContain('floating-card--bottom-start');
      expect(html, tone).toContain('<p>карточка</p>');
      expectNoHeadings(html);
    }
  });

  it('по умолчанию остаётся в потоке', async () => {
    const html = await render(FloatingCard, { slots: { default: 'в потоке' } });

    expect(html).toContain('floating-card--surface');
    expect(html).not.toContain('floating-card--bottom-start');
    expect(html).not.toContain('floating-card--top-end');
  });
});
