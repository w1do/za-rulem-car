import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../src/pages/api/leads';

const PLATFORM = 'https://backend.example';
const API_KEY = 'pk_test';

type Handler = (context: unknown) => Promise<Response>;

function request(body: unknown, init: RequestInit = {}): Request {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  return new Request('https://za-rulem.org/api/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    ...init,
  });
}

function call(input: Request): Promise<Response> {
  const handler = POST as unknown as Handler;
  return handler({ request: input });
}

const validLead = {
  source: 'contacts',
  requestId: 'lead-1',
  subject: 'Заявка со страницы контактов',
  message: 'Клиент просит перезвонить.',
  phone: '+7 900 000-00-00',
  email: null,
  pageUrl: 'https://za-rulem.org/contacts',
  details: { intent: null },
};

const created = (id: string): Response =>
  new Response(JSON.stringify({ data: { id, status: 'new' } }), { status: 201 });

describe('эндпоинт /api/leads', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    delete process.env['W1DO_BASE_URL'];
    delete process.env['W1DO_API_KEY'];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['W1DO_BASE_URL'];
    delete process.env['W1DO_API_KEY'];
  });

  it('без адреса и ключа платформы отвечает 503 leads_unavailable', async () => {
    const response = await call(request(validLead));
    expect(response.status).toBe(503);
    const payload = (await response.json()) as { error: { code: string; message: string } };
    expect(payload.error.code).toBe('leads_unavailable');
    expect(payload.error.message.length).toBeGreaterThan(0);
  });

  it('без ключа платформы отвечает 503', async () => {
    process.env['W1DO_BASE_URL'] = PLATFORM;
    const response = await call(request(validLead));
    expect(response.status).toBe(503);
  });

  it('отклоняет невалидное тело', async () => {
    process.env['W1DO_BASE_URL'] = PLATFORM;
    process.env['W1DO_API_KEY'] = API_KEY;

    const broken = await call(request('{не json'));
    expect(broken.status).toBe(400);
    expect(((await broken.json()) as { error: { code: string } }).error.code).toBe('validation_failed');

    const withoutPhone = await call(request({ ...validLead, phone: '' }));
    expect(withoutPhone.status).toBe(400);

    const wrongEmail = await call(request({ ...validLead, email: 'не-почта' }));
    expect(wrongEmail.status).toBe(400);

    const wrongSource = await call(request({ ...validLead, source: 'Контакты!' }));
    expect(wrongSource.status).toBe(400);
  });

  it('ограничивает размер тела', async () => {
    process.env['W1DO_BASE_URL'] = PLATFORM;
    process.env['W1DO_API_KEY'] = API_KEY;
    const response = await call(request({ ...validLead, message: 'а'.repeat(20_000) }));
    expect(response.status).toBe(413);
  });

  it('отправляет заявку в публичный приём платформы и возвращает её номер', async () => {
    process.env['W1DO_BASE_URL'] = PLATFORM;
    process.env['W1DO_API_KEY'] = API_KEY;
    const fetchMock = vi.fn(() => Promise.resolve(created('lead-42')));
    vi.stubGlobal('fetch', fetchMock);

    const response = await call(request({ ...validLead, secret: 'не отправлять' }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true, id: 'lead-42' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${PLATFORM}/api/v1/leads`);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['X-Api-Key']).toBe(API_KEY);
    const sent = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(sent).toMatchObject({
      source: 'contacts',
      phone: '+7 900 000-00-00',
      subject: 'Заявка со страницы контактов',
      message: 'Клиент просит перезвонить.',
    });
    expect(sent['payload']).toMatchObject({ request_id: 'lead-1', page_url: 'https://za-rulem.org/contacts' });
    expect(sent).not.toHaveProperty('secret');
  });

  it('гасит заявку с заполненной ловушкой, не обращаясь к платформе', async () => {
    process.env['W1DO_BASE_URL'] = PLATFORM;
    process.env['W1DO_API_KEY'] = API_KEY;
    const fetchMock = vi.fn(() => Promise.resolve(created('lead-42')));
    vi.stubGlobal('fetch', fetchMock);

    const response = await call(request({ ...validLead, honeypot: 'Рога и копыта' }));

    expect(response.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('пробрасывает отказ валидации платформы текстом поля', async () => {
    process.env['W1DO_BASE_URL'] = PLATFORM;
    process.env['W1DO_API_KEY'] = API_KEY;
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              error: { code: 'validation_failed', message: 'The given data was invalid.', details: { contact: ['Нужен телефон или почта.'] } },
            }),
            { status: 422 },
          ),
        ),
      ),
    );

    const response = await call(request(validLead));
    expect(response.status).toBe(422);
    const payload = (await response.json()) as { error: { code: string; message: string } };
    expect(payload.error.code).toBe('validation_failed');
    expect(payload.error.message).toBe('Нужен телефон или почта.');
  });

  it('отвечает 429, когда платформа ограничила частоту', async () => {
    process.env['W1DO_BASE_URL'] = PLATFORM;
    process.env['W1DO_API_KEY'] = API_KEY;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{"error":{"code":"too_many_leads"}}', { status: 429 }))),
    );

    const response = await call(request(validLead));
    expect(response.status).toBe(429);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('too_many_leads');
  });

  it('отвечает 502, когда платформа недоступна', async () => {
    process.env['W1DO_BASE_URL'] = PLATFORM;
    process.env['W1DO_API_KEY'] = API_KEY;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('network down'))),
    );

    const response = await call(request(validLead));
    expect(response.status).toBe(502);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('leads_upstream_error');
  });

  it('отвечает 502 на отказ платформы по ключу', async () => {
    process.env['W1DO_BASE_URL'] = PLATFORM;
    process.env['W1DO_API_KEY'] = API_KEY;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{"error":{"code":"unauthenticated"}}', { status: 401 }))),
    );

    const response = await call(request(validLead));
    expect(response.status).toBe(502);
  });
});
