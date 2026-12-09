import { describe, expect, it } from 'vitest';
import { splitSectionHeading } from '../src/lib/section-heading';

/**
 * Двухтонный заголовок: хелпер режет строку CMS на строки, но не меняет текст —
 * слова те же и в том же порядке, пустых строк не выдумывает.
 */
describe('splitSectionHeading', () => {
  it('короткий заголовок делит пополам по числу слов', () => {
    expect(splitSectionHeading('Статьи для водителей', { maxLines: 2, balance: 'words' })).toEqual([
      'Статьи для',
      'водителей',
    ]);
  });

  it('длинный заголовок укладывается в две строки по лимиту слов', () => {
    expect(
      splitSectionHeading('Как заказать помощь на дороге в любое время суток', {
        maxLines: 2,
        balance: 'words',
      }),
    ).toEqual(['Как заказать помощь на дороге', 'в любое время суток']);
  });

  it('двоеточие становится границей строк', () => {
    expect(
      splitSectionHeading('Услуги: техпомощь и топливо', {
        maxLines: 2,
        breakOnMark: true,
        balance: 'half',
      }),
    ).toEqual(['Услуги:', 'техпомощь и топливо']);
  });

  it('тире тоже граница строк', () => {
    expect(
      splitSectionHeading('Помощь — техпомощь и топливо', {
        maxLines: 2,
        breakOnMark: true,
        balance: 'half',
      }),
    ).toEqual(['Помощь —', 'техпомощь и топливо']);
  });

  it('без знака две строки ровняются по длине', () => {
    expect(splitSectionHeading('Помощь на трассе', { maxLines: 2, balance: 'half' })).toEqual([
      'Помощь',
      'на трассе',
    ]);
  });

  it('строки набираются до средней длины в пределах лимита', () => {
    expect(splitSectionHeading('Как заказать помощь', { maxLines: 3, balance: 'width' })).toEqual([
      'Как',
      'заказать',
      'помощь',
    ]);
  });

  it('строка из одного слова остаётся одной строкой', () => {
    expect(splitSectionHeading('Услуги', { maxLines: 3 })).toEqual(['Услуги']);
  });

  it('пустая строка даёт пустой список, а не пустую строку в заголовке', () => {
    expect(splitSectionHeading(null)).toEqual([]);
    expect(splitSectionHeading('')).toEqual([]);
    expect(splitSectionHeading('   ')).toEqual([]);
  });

  it('число строк не больше лимита, текст не меняется и не дублируется', () => {
    const titles = [
      'Частые вопросы о помощи на дороге',
      'Партнёры и скидки',
      'Услуги: техпомощь и топливо',
    ] as const;

    for (const title of titles) {
      for (const maxLines of [2, 3] as const) {
        for (const balance of ['words', 'half', 'width'] as const) {
          const lines = splitSectionHeading(title, { maxLines, balance });
          expect(lines.length).toBeLessThanOrEqual(maxLines);
          expect(lines.every((line) => line !== '')).toBe(true);
          expect(lines.join(' ')).toBe(title);
        }
      }
    }
  });
});
