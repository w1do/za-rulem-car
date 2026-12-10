import { describe, expect, it } from 'vitest';
import { formatReadingTime, readingTime, wordCount } from '../src/lib/reading-time';

/** Текст из `count` слов кириллицей — база для проверки скорости чтения. */
function text(count: number): string {
  return Array.from({ length: count }, () => 'слово').join(' ');
}

describe('время чтения поста', () => {
  it('пустой текст — одна минута', () => {
    expect(readingTime('')).toBe(1);
    expect(readingTime('   \n\n')).toBe(1);
    expect(formatReadingTime(readingTime(''))).toBe('1 мин чтения');
  });

  it('180 слов в минуту, округление вверх', () => {
    expect(readingTime(text(180))).toBe(1);
    expect(readingTime(text(181))).toBe(2);
    expect(readingTime(text(360))).toBe(2);
    expect(readingTime(text(361))).toBe(3);
  });

  it('код не считается ни в фенсах, ни в инлайн-строках', () => {
    const markdown = '```\nconst answer = 42;\n```\n\nЗатем `npm run build` и всё.';
    expect(wordCount(markdown)).toBe(3);
  });

  it('html-теги и их атрибуты не считаются', () => {
    expect(wordCount('<p class="lead">Привет, мир</p>')).toBe(2);
  });

  it('ссылка считается по своему тексту, адрес — нет', () => {
    expect(wordCount('Смотрите [техпомощь](/moscow/services/tehpomosch) на трассе')).toBe(4);
  });

  it('маркеры заголовков, списков и цитат не слова', () => {
    expect(wordCount('## Раздел\n\n- первый\n- второй\n\n> цитата')).toBe(4);
  });

  it('числа и латиница считаются словами', () => {
    expect(wordCount('Трасса М-4 и знак 3.24')).toBe(7);
    expect(wordCount('AI-95 на АЗС')).toBe(4);
  });
});

describe('подпись времени чтения', () => {
  it('единица везде «мин чтения»', () => {
    expect(formatReadingTime(1)).toBe('1 мин чтения');
    expect(formatReadingTime(2)).toBe('2 мин чтения');
    expect(formatReadingTime(5)).toBe('5 мин чтения');
    expect(formatReadingTime(12)).toBe('12 мин чтения');
  });

  it('меньше минуты и мусор на входе — одна минута', () => {
    expect(formatReadingTime(0)).toBe('1 мин чтения');
    expect(formatReadingTime(-3)).toBe('1 мин чтения');
    expect(formatReadingTime(Number.NaN)).toBe('1 мин чтения');
  });
});
