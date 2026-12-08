import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../src/pages/api/leads';

const ORIGIN = 'https://legacy.example';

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

describe('эндпоинт /api/leads', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    delete process.env['LEGACY_API_ORIGIN'];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['LEGACY_API_ORIGIN'];
  });

  it('без LEGACY_API_ORIGIN отвечает 503 leads_unavailable', async () => {
    const response = await call(request(validLead));
    expect(response.status).toBe(503);
    const payload = (await response.json()) as { error: { code: string; message: string } };
    expect(payload.error.code).toBe('leads_unavailable');
    expect(payload.error.message.length).toBeGreaterThan(0);
  });

  it('отклоняет невалидное тело', async () => {
    process.env['LEGACY_API_ORIGIN'] = ORIGIN;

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
    process.env['LEGACY_API_ORIGIN'] = ORIGIN;
    const response = await call(request({ ...validLead, message: 'а'.repeat(20_000) }));
    expect(response.status).toBe(413);
  });

  it('проксирует заявку в старое API без лишних полей', async () => {
    process.env['LEGACY_API_ORIGIN'] = ORIGIN;
    const fetchMock = vi.fn(() => Promise.resolve(new Response('{"ok":true}', { status: 200 })));
    vi.stubGlobal('fetch', fetchMock);

    const response = await call(request({ ...validLead, secret: 'не отправлять' }));

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${ORIGIN}/api/leads`);
    expect(init.method).toBe('POST');
    const sent = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(sent).toMatchObject({ source: 'contacts', phone: '+7 900 000-00-00', requestId: 'lead-1' });
    expect(sent).not.toHaveProperty('secret');
  });

  it('пробрасывает отказ валидации старого API', async () => {
    process.env['LEGACY_API_ORIGIN'] = ORIGIN;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{"error":{"code":"validation_failed"}}', { status: 422 }))),
    );

    const response = await call(request(validLead));
    expect(response.status).toBe(422);
  });

  it('отвечает 502, когда старое API недоступно', async () => {
    process.env['LEGACY_API_ORIGIN'] = ORIGIN;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('network down'))),
    );

    const response = await call(request(validLead));
    expect(response.status).toBe(502);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('leads_upstream_error');
  });
});
