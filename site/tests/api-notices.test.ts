import { describe, expect, it } from 'vitest';
import { ApiError } from '../src/lib/api/errors';
import { actionErrorMessage, apiNotice } from '../src/lib/api/notices';

function error(status: number, code = 'x', message = 'Текст'): ApiError {
  return new ApiError(message, { status, code });
}

describe('экраны ошибок API', () => {
  it('401 ведёт на вход с next', () => {
    const notice = apiNotice(error(401), '/account');
    expect(notice.loginHref).toBe('/login?next=%2Faccount');
  });

  it('402 и 403 объясняют разные причины', () => {
    expect(apiNotice(error(402, 'subscription_required'), '/cabinet').title).toContain('подписка');
    expect(apiNotice(error(403, 'forbidden'), '/cabinet').title).toBe('Нет доступа');
  });

  it('429 показывает Retry-After', () => {
    const notice = apiNotice(new ApiError('Много', { status: 429, code: 'rate_limited', retryAfterSeconds: 30 }), '/login');
    expect(notice.message).toContain('30');
  });

  it('неизвестная ошибка и сеть дают экран с повтором', () => {
    expect(apiNotice(new Error('boom'), '/drivers').retryHref).toBe('/drivers');
    expect(apiNotice(error(0, 'network'), '/drivers').title).toBe('Сервис недоступен');
  });

  it('ошибки полей склеиваются в текст действия', () => {
    const apiError = new ApiError('Некорректные данные', {
      status: 422,
      code: 'validation_failed',
      details: [{ field: 'phone', message: 'String should have at least 5 characters' }],
    });
    expect(actionErrorMessage(apiError)).toBe('phone: слишком короткое значение');
  });
});
