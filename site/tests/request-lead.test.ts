import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildLeadRequest } from '../src/components/api/RequestForm';
import { LeadSubmitError, submitLead } from '../src/lib/leads';
import { parseLeadPayload } from '../src/pages/api/leads';

/** Пустая форма: остальные поля заполняются в каждом тесте. */
const EMPTY = { name: '', phone: '', email: '', telegram: '', city: '', point: '', message: '', website: '' };

function created(): Response {
  return new Response(JSON.stringify({ ok: true, id: 'lead-7' }), { status: 201 });
}

describe('заявка со страницы /request', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('переводит поля формы в тело заявки', () => {
    const request = buildLeadRequest({
      name: 'Ирина',
      phone: '+7 978 000-11-22',
      email: 'irina@example.ru',
      telegram: '@irina',
      city: 'Симферополь',
      point: 'АЗС на Ялтинской',
      message: 'Закончился бензин у обочины.',
      website: '',
    });

    expect(request.source).toBe('request-page');
    expect(request.subject).toBe('Заявка с сайта');
    expect(request.phone).toBe('+7 978 000-11-22');
    expect(request.email).toBe('irina@example.ru');
    expect(request.telegram).toBe('@irina');
    expect(request.requestId.length).toBeGreaterThan(0);
    expect(request.message).toBe(
      ['Закончился бензин у обочины.', '', 'Имя: Ирина', 'Город: Симферополь', 'Точка: АЗС на Ялтинской'].join('\n'),
    );
    expect(request.details).toEqual({ name: 'Ирина', city: 'Симферополь', point: 'АЗС на Ялтинской' });
    expect(request.honeypot).toBe('');
  });

  it('оставляет только телефон и тему, если остальное пусто', () => {
    const request = buildLeadRequest({ ...EMPTY, phone: ' +7 978 000-11-22 ' });

    expect(request.phone).toBe('+7 978 000-11-22');
    expect(request.email).toBeNull();
    expect(request.telegram).toBeNull();
    expect(request.message).toBe('Клиент просит перезвонить.');
    expect(request.details).toEqual({});
  });

  it('отправляет собранную заявку на серверный /api/leads', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(created()));
    vi.stubGlobal('fetch', fetchMock);

    await submitLead(
      buildLeadRequest({ ...EMPTY, phone: '+7 978 000-11-22', city: 'Симферополь', point: 'Трасса 35-й км' }),
    );

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/leads');
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      source: 'request-page',
      subject: 'Заявка с сайта',
      phone: '+7 978 000-11-22',
      email: null,
      telegram: null,
      honeypot: '',
      details: { city: 'Симферополь', point: 'Трасса 35-й км' },
    });
    expect(typeof body['requestId']).toBe('string');
    expect(String(body['requestId'])).not.toBe('');
  });

  it('тело формы проходит входной валидатор /api/leads с requestId', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(created()));
    vi.stubGlobal('fetch', fetchMock);

    await submitLead(
      buildLeadRequest({
        name: 'Ирина',
        phone: '+7 978 000-11-22',
        email: 'irina@example.ru',
        telegram: '@irina',
        city: 'Симферополь',
        point: 'АЗС на Ялтинской',
        message: 'Закончился бензин у обочины.',
        website: '',
      }),
    );

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    const parsed = parseLeadPayload(body);
    if (!parsed.ok) throw new Error(`валидатор /api/leads отверг тело формы: ${parsed.message}`);

    expect(parsed.payload).toMatchObject({
      source: 'request-page',
      subject: 'Заявка с сайта',
      phone: '+7 978 000-11-22',
      email: 'irina@example.ru',
      telegram: '@irina',
      details: { name: 'Ирина', city: 'Симферополь', point: 'АЗС на Ялтинской' },
    });
    expect(parsed.payload.requestId).toBe(body['requestId']);
    expect(parsed.payload.requestId.length).toBeGreaterThan(0);
  });

  it('входной валидатор /api/leads отвергает тело без requestId', () => {
    const parsed = parseLeadPayload({
      source: 'request-page',
      subject: 'Заявка с сайта',
      message: 'Клиент просит перезвонить.',
      phone: '+7 978 000-11-22',
    });

    expect(parsed.ok).toBe(false);
  });

  it('показывает полевые ошибки из отказа сервиса', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              error: {
                code: 'validation_failed',
                message: 'The given data was invalid.',
                details: { phone: ['Номер телефона обязателен.'], message: ['Опишите ситуацию.'] },
              },
            }),
            { status: 422 },
          ),
        ),
      ),
    );

    const error = await submitLead(buildLeadRequest({ ...EMPTY, phone: '+7 978 000-11-22' })).catch(
      (reason: unknown) => reason,
    );

    expect(error).toBeInstanceOf(LeadSubmitError);
    expect((error as LeadSubmitError).kind).toBe('validation');
    expect((error as LeadSubmitError).details).toEqual({
      phone: 'Номер телефона обязателен.',
      message: 'Опишите ситуацию.',
    });
  });
});
