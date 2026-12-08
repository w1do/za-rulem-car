import { describe, expect, it } from 'vitest';
import { CHECKOUT_UNAVAILABLE_MESSAGE, checkoutErrorMessage } from '../src/lib/api/checkout';
import { ApiError } from '../src/lib/api/errors';

function apiError(status: number, code = 'error'): ApiError {
  return new ApiError('ответ API', { status, code });
}

describe('ошибки оформления подписки', () => {
  it('объясняет, что оплата настраивается, когда шлюз недоступен', () => {
    expect(checkoutErrorMessage(apiError(502, 'internal'))).toBe(CHECKOUT_UNAVAILABLE_MESSAGE);
    expect(checkoutErrorMessage(apiError(0, 'network'))).toBe(CHECKOUT_UNAVAILABLE_MESSAGE);
    expect(checkoutErrorMessage(new Error('boom'))).toBe(CHECKOUT_UNAVAILABLE_MESSAGE);
  });

  it('разводит занятый тариф, истёкшую сессию и невыбранный тариф', () => {
    expect(checkoutErrorMessage(apiError(409))).toContain('уже активна');
    expect(checkoutErrorMessage(apiError(401))).toContain('Сессия истекла');
    expect(checkoutErrorMessage(apiError(422))).toContain('Тариф не выбран');
  });
});
