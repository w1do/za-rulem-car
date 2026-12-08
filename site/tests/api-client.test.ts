import { describe, expect, it } from 'vitest';
import { createApiClient } from '../src/lib/api/client';
import { ApiError, ApiNotFoundError, fieldErrorsFrom } from '../src/lib/api/errors';
import { createApiTransport } from '../src/lib/api/http';

function client(routes: (url: URL, init?: RequestInit) => Response, token: string | null = null) {
  const transport = createApiTransport({
    baseUrl: 'http://api.test',
    timeoutMs: 500,
    fetchImpl: (async (input, init) => routes(new URL(String(input)), init)) as typeof fetch,
  });
  return createApiClient(transport, { token });
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

describe('api client', () => {
  it('разбирает успешный ответ и передаёт фильтры в query', async () => {
    let seenUrl = '';
    const api = client((url) => {
      seenUrl = url.toString();
      return json({ items: [], total: 0, page: 2, per_page: 12 });
    });
    const page = await api.executors({ service_type: 'tech_help', city: 'Москва', radius_km: 30, page: 2 });
    expect(page.total).toBe(0);
    expect(seenUrl).toContain('/api/v1/public/executors');
    expect(seenUrl).toContain('service_type=tech_help');
    expect(new URL(seenUrl).searchParams.get('city')).toBe('Москва');
    expect(new URL(seenUrl).searchParams.get('radius_km')).toBe('30');
  });

  it('ставит Authorization: Bearer, когда есть сессия', async () => {
    let auth: string | null = null;
    const api = client((_url, init) => {
      auth = new Headers(init?.headers).get('authorization');
      return json({ id: 1, email: 'a@b.ru', roles: ['client'], is_verified: true });
    }, 'token-123');
    await api.me();
    expect(auth).toBe('Bearer token-123');
  });

  it('422: собирает ошибки полей из details и переводит типовые сообщения', async () => {
    const api = client(() =>
      json(
        {
          error: {
            code: 'validation_failed',
            message: 'Некорректные данные запроса',
            details: [
              { field: 'contact_phone', message: 'Field required' },
              { field: 'contact_email', message: 'Input should be a valid email' },
            ],
          },
        },
        422,
      ),
    );
    const error = await api.createRequest({
      service_type: 'fuel_delivery',
      lat: 55,
      lon: 37,
      contact_name: 'Иван',
      contact_phone: '',
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    const apiError = error as ApiError;
    expect(apiError.status).toBe(422);
    expect(apiError.code).toBe('validation_failed');
    expect(apiError.fieldErrors['contact_phone']).toBe('Это поле обязательно');
    expect(apiError.fieldErrors['contact_email']).toBe('Некорректный адрес почты');
  });

  it('различает 401, 402, 403 и 409 по статусу и коду', async () => {
    const cases: ReadonlyArray<[number, string]> = [
      [401, 'unauthorized'],
      [402, 'subscription_required'],
      [403, 'forbidden'],
      [409, 'conflict'],
    ];
    for (const [status, code] of cases) {
      const api = client(() => json({ error: { code, message: `Ошибка ${status}`, details: null } }, status));
      const error = (await api.cancelRequest(5).catch((caught: unknown) => caught)) as ApiError;
      expect(error).toBeInstanceOf(ApiError);
      expect(error.status).toBe(status);
      expect(error.code).toBe(code);
    }
  });

  it('404 отвечает ApiNotFoundError', async () => {
    const api = client(() => json({ error: { code: 'not_found', message: 'Нет', details: null } }, 404));
    const error = await api.executor(999).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiNotFoundError);
    expect((error as ApiNotFoundError).status).toBe(404);
  });

  it('429 сохраняет Retry-After', async () => {
    const api = client(() =>
      json({ error: { code: 'rate_limited', message: 'Много', details: null } }, 429, { 'Retry-After': '60' }),
    );
    const error = (await api.requestMagicLink('a@b.ru').catch((caught: unknown) => caught)) as ApiError;
    expect(error.status).toBe(429);
    expect(error.retryAfterSeconds).toBe(60);
  });

  it('сетевой сбой — статус 0 и код network', async () => {
    const transport = createApiTransport({
      baseUrl: 'http://api.test',
      timeoutMs: 100,
      fetchImpl: (async () => {
        throw new TypeError('fetch failed');
      }) as typeof fetch,
    });
    const error = (await createApiClient(transport).meta().catch((caught: unknown) => caught)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.code).toBe('network');
    expect(error.isTransport).toBe(true);
  });

  it('не-JSON успешный ответ — invalid_response, 204 — undefined', async () => {
    const broken = client(() => new Response('<html>', { status: 200 }));
    const error = (await broken.meta().catch((caught: unknown) => caught)) as ApiError;
    expect(error.code).toBe('invalid_response');

    const empty = client(() => new Response(null, { status: 204 }));
    await expect(empty.withdrawResponse(4)).resolves.toBeUndefined();
  });

  it('fieldErrorsFrom игнорирует мусор и не дублирует поля', () => {
    expect(fieldErrorsFrom([{ field: 'lat', message: 'Field required' }, { field: 'lat', message: 'x' }, null])).toEqual({
      lat: 'Это поле обязательно',
    });
    expect(fieldErrorsFrom('oops')).toEqual({});
  });
});
