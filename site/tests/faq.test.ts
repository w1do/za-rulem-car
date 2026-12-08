import { describe, expect, it } from 'vitest';
import { makeEntry } from './fixtures/cms';
import { faqHubJsonLd, faqJsonLdItems } from '../src/lib/faq';

const published = makeEntry('faq', 'dostavka-topliva', {
  question: 'Можно ли заказать бензин на дом?',
  answer_short: 'Да, привезём в канистрах к дому или на трассу.',
  is_published: true,
});

describe('вопросы для FAQPage из коллекции faq', () => {
  it('берёт опубликованный вопрос с коротким ответом', () => {
    expect(faqJsonLdItems([published])).toEqual([
      {
        question: 'Можно ли заказать бензин на дом?',
        answer: 'Да, привезём в канистрах к дому или на трассу.',
      },
    ]);
  });

  it('пропускает неопубликованный вопрос', () => {
    const draft = makeEntry('faq', 'skolko-zhdat', {
      question: 'Сколько ждать мастера?',
      answer_short: 'Время называет исполнитель.',
      is_published: false,
    });
    expect(faqJsonLdItems([draft, published])).toEqual(faqJsonLdItems([published]));
  });

  it('пропускает запись без answer_short: в Schema.org идёт только он', () => {
    const withoutShort = makeEntry('faq', 'bez-otveta', {
      question: 'Есть ли скидки?',
      answer: 'Подробный ответ без короткой версии.',
      is_published: true,
    });
    expect(faqJsonLdItems([withoutShort])).toEqual([]);
  });

  it('без поля question берёт название записи', () => {
    const untitled = makeEntry('faq', 'bez-voprosa', { answer_short: 'Короткий ответ.' }, 'Вопрос из названия');
    expect(faqJsonLdItems([untitled])).toEqual([{ question: 'Вопрос из названия', answer: 'Короткий ответ.' }]);
  });
});

describe('разметка FAQPage хаба /voprosy', () => {
  it('собирает FAQPage из всех опубликованных вопросов', () => {
    const second = makeEntry('faq', 'tehpomosch-na-doroge', {
      question: 'Что делать, если машина заглохла?',
      answer_short: 'Съехать на обочину и оставить заявку.',
      is_published: true,
    });
    const schemas = faqHubJsonLd([published, second]);
    expect(schemas).toHaveLength(1);
    expect(schemas[0]).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Можно ли заказать бензин на дом?',
          acceptedAnswer: { '@type': 'Answer', text: 'Да, привезём в канистрах к дому или на трассу.' },
        },
        {
          '@type': 'Question',
          name: 'Что делать, если машина заглохла?',
          acceptedAnswer: { '@type': 'Answer', text: 'Съехать на обочину и оставить заявку.' },
        },
      ],
    });
  });

  it('на пустом списке FAQPage не выводится', () => {
    expect(faqHubJsonLd([])).toEqual([]);
    const draft = makeEntry('faq', 'chernovik', { question: 'Вопрос', answer_short: 'Ответ', is_published: false });
    expect(faqHubJsonLd([draft])).toEqual([]);
  });
});
