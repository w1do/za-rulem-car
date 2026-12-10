import { describe, expect, it } from 'vitest';
import {
  MAP_LEAD_CHIPS,
  MAP_LEAD_SERVER_FIELDS,
  MAP_LEAD_SOURCE,
  MAP_LEAD_SUBJECT,
  appendProblem,
  buildMapLeadRequest,
  leadServerErrorText,
  mapLeadServerErrors,
  splitContact,
  validateMapLead,
} from '../src/lib/map-lead';
import type { MapLeadFields } from '../src/lib/map-lead';
import { parseLeadPayload } from '../src/pages/api/leads';

/**
 * Заявка с карты: поля модалки → тело `/api/leads`. Проверяем текст, контакты,
 * details с координатами и сервисом и то, что тело проходит валидатор сайта.
 */

const POINT = { latitude: 55.7558, longitude: 37.6173 };
const PARTNER = { slug: 'severny-veter', name: 'Северный ветер', discount: '−15%' };

function fields(overrides: Partial<MapLeadFields> = {}): MapLeadFields {
  return {
    name: 'Ирина',
    phone: '+7 (978) 123-45-67',
    contact: '',
    problem: 'Закончился бензин у обочины',
    address: 'Москва, Ленинградское шоссе, 10',
    point: POINT,
    city: 'Москва',
    partner: PARTNER,
    honeypot: '',
    ...overrides,
  };
}

describe('контакт из одного поля', () => {
  it('раскладывает почту и ник в telegram', () => {
    expect(splitContact('irina@example.ru')).toEqual({ telegram: null, email: 'irina@example.ru' });
    expect(splitContact('@irina')).toEqual({ telegram: '@irina', email: null });
    expect(splitContact('irina')).toEqual({ telegram: '@irina', email: null });
    expect(splitContact('   ')).toEqual({ telegram: null, email: null });
  });
});

describe('чипы частых ситуаций', () => {
  it('подставляют текст в пустое поле и дописывают к набранному', () => {
    expect(appendProblem('', 'Эвакуатор')).toBe('Эвакуатор');
    expect(appendProblem('Не заводится', 'Прикурить')).toBe('Не заводится. Прикурить');
    expect(appendProblem('Не заводится.', 'Прикурить')).toBe('Не заводится. Прикурить');
  });

  it('не дублирует уже выбранную ситуацию', () => {
    expect(appendProblem('Не заводится', 'Не заводится')).toBe('Не заводится');
  });

  it('держит набор ситуаций для модалки', () => {
    expect(MAP_LEAD_CHIPS).toContain('Не заводится');
    expect(MAP_LEAD_CHIPS).toContain('Эвакуатор');
  });
});

describe('проверка полей до отправки', () => {
  it('пустая форма требует имя, телефон, проблему и согласие', () => {
    const errors = validateMapLead(
      fields({ name: '', phone: '', contact: '', problem: '', address: '', point: null, city: null, partner: null }),
      false,
    );

    expect(Object.keys(errors).sort()).toEqual(['consent', 'name', 'phone', 'problem']);
  });

  it('заполненная форма ошибок не даёт', () => {
    expect(validateMapLead(fields(), true)).toEqual({});
  });

  it('кривой контакт не пропускается, почта и ник проходят', () => {
    expect(validateMapLead(fields({ contact: 'nick@tg' }), true)['contact']).toBeDefined();
    expect(validateMapLead(fields({ contact: 'irina@example.ru' }), true)).toEqual({});
    expect(validateMapLead(fields({ contact: '@irina' }), true)).toEqual({});
  });
});

describe('тело заявки', () => {
  it('кладёт имя, проблему, адрес, точку и сервис в поля заявки', () => {
    const request = buildMapLeadRequest(fields({ contact: 'irina@example.ru' }));

    expect(request.source).toBe(MAP_LEAD_SOURCE);
    expect(request.subject).toBe(MAP_LEAD_SUBJECT);
    expect(request.phone).toBe('+79781234567');
    expect(request.email).toBe('irina@example.ru');
    expect(request.telegram).toBeNull();
    expect(request.honeypot).toBe('');
    expect(request.requestId.length).toBeGreaterThan(0);
    expect(request.message).toBe(
      ['Закончился бензин у обочины', '', 'Имя: Ирина', 'Адрес: Москва, Ленинградское шоссе, 10'].join('\n'),
    );
    expect(request.details).toEqual({
      name: 'Ирина',
      lat: '55.755800',
      lon: '37.617300',
      address: 'Москва, Ленинградское шоссе, 10',
      city: 'Москва',
      partner_slug: 'severny-veter',
      partner_name: 'Северный ветер',
      discount: '−15%',
    });
  });

  it('отправляет имя отдельным полем деталей и строкой в тексте, обрезая пробелы', () => {
    const request = buildMapLeadRequest(
      fields({ name: '  Тест  ', address: '', point: null, city: null, partner: null }),
    );

    expect(request.details).toEqual({ name: 'Тест' });
    expect(request.message).toBe(['Закончился бензин у обочины', '', 'Имя: Тест'].join('\n'));
  });

  it('без имени не оставляет пустых деталей и строки в тексте', () => {
    const request = buildMapLeadRequest(fields({ name: '   ', address: '', point: null, city: null, partner: null }));

    expect(request.details).toEqual({});
    expect(request.message).toBe('Закончился бензин у обочины');
  });

  it('без точки и сервиса оставляет только то, что есть', () => {
    const request = buildMapLeadRequest(
      fields({ point: null, city: null, partner: null, address: '', contact: '@irina' }),
    );

    expect(request.details).toEqual({ name: 'Ирина' });
    expect(request.message).toBe(['Закончился бензин у обочины', '', 'Имя: Ирина'].join('\n'));
    expect(request.email).toBeNull();
    expect(request.telegram).toBe('@irina');
  });

  it('округляет координаты до шести знаков', () => {
    const request = buildMapLeadRequest(
      fields({ point: { latitude: 55.755812345, longitude: 37.617399999 } }),
    );
    const details = request.details ?? {};

    expect(details['lat']).toBe('55.755812');
    expect(details['lon']).toBe('37.617400');
  });

  it('отправляет details только строками: числа платформа отвергает с 422', () => {
    const request = buildMapLeadRequest(
      fields({
        phone: '+7 (546) 456-54-64',
        contact: '@WEFWEFWEF',
        problem: 'BTRTEGHRTHRTH. Не заводится',
        address:
          'Центральная площадь, Дом Печати, Центральный административный округ, Тюмень, городской округ Тюмень, Тюменская область, Уральский федеральный округ, 625000, Россия',
        point: { latitude: 57.15298, longitude: 65.54123 },
        city: 'Тюмень',
      }),
    );

    const details = request.details ?? {};
    for (const [key, value] of Object.entries(details)) {
      expect(typeof value, `details.${key} должен быть строкой`).toBe('string');
    }
    expect(details['lat']).toBe('57.152980');
    expect(details['lon']).toBe('65.541230');
    expect(details['name']).toBe('Ирина');
  });

  it('тело проходит входной валидатор /api/leads', () => {
    const request = buildMapLeadRequest(fields());
    const parsed = parseLeadPayload({
      source: request.source,
      requestId: request.requestId,
      subject: request.subject,
      message: request.message,
      phone: request.phone,
      email: request.email ?? null,
      telegram: request.telegram ?? null,
      pageUrl: 'https://za-rulem.org/',
      details: request.details ?? {},
      honeypot: request.honeypot ?? null,
    });

    if (!parsed.ok) throw new Error(`валидатор /api/leads отверг заявку с карты: ${parsed.message}`);
    expect(parsed.payload.details).toEqual(request.details);
    expect(parsed.payload.source).toBe('home-map');
  });
});

describe('отказ сервиса заявок по полям', () => {
  it('привязывает поля сервиса к полям модалки', () => {
    const failure = mapLeadServerErrors({
      'payload.name': 'Имя обязательно.',
      phone: 'Телефон обязателен.',
      telegram: 'Ник не найден.',
      message: 'Опишите ситуацию.',
    });

    expect(failure.fields).toEqual({
      name: 'Имя обязательно.',
      phone: 'Телефон обязателен.',
      contact: 'Ник не найден.',
      problem: 'Опишите ситуацию.',
    });
    expect(failure.other).toEqual([]);
    expect(leadServerErrorText(failure)).toBe('Проверьте выделенные поля и отправьте ещё раз.');
  });

  it('держит маппинг имени, телефона, почты, telegram, темы и текста', () => {
    expect(MAP_LEAD_SERVER_FIELDS['name']).toBe('name');
    expect(MAP_LEAD_SERVER_FIELDS['payload.name']).toBe('name');
    expect(MAP_LEAD_SERVER_FIELDS['phone']).toBe('phone');
    expect(MAP_LEAD_SERVER_FIELDS['email']).toBe('contact');
    expect(MAP_LEAD_SERVER_FIELDS['telegram']).toBe('contact');
    expect(MAP_LEAD_SERVER_FIELDS['subject']).toBe('problem');
    expect(MAP_LEAD_SERVER_FIELDS['message']).toBe('problem');
  });

  it('поле вне формы показывает текст с названием, а не общую фразу', () => {
    const failure = mapLeadServerErrors({
      'payload.lat': 'The payload.lat field must be a string.',
      'payload.lon': 'The payload.lon field must be a string.',
    });

    expect(failure.fields).toEqual({});
    expect(failure.other).toEqual([
      'Координаты: The payload.lat field must be a string.',
      'Координаты: The payload.lon field must be a string.',
    ]);
    expect(leadServerErrorText(failure)).toBe(
      [
        'Координаты: The payload.lat field must be a string.',
        'Координаты: The payload.lon field must be a string.',
      ].join('\n'),
    );
  });

  it('неизвестное поле выводится своим ключом, пустой отказ пропускается', () => {
    const failure = mapLeadServerErrors({ website: 'Ловушка заполнена.', phone: '' });

    expect(failure.fields).toEqual({});
    expect(failure.other).toEqual(['website: Ловушка заполнена.']);
  });

  it('поля формы и поля вне её показываются вместе', () => {
    const failure = mapLeadServerErrors({
      phone: 'Телефон обязателен.',
      'payload.city': 'Город неизвестен.',
    });

    expect(leadServerErrorText(failure)).toBe(
      ['Проверьте выделенные поля и отправьте ещё раз.', 'Город: Город неизвестен.'].join('\n'),
    );
  });
});
