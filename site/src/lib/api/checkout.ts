import { isApiError } from './errors';

/** Шлюз не подключён или ответил сбоем: обещаний не даём, объясняем словами. */
export const CHECKOUT_UNAVAILABLE_MESSAGE =
  'Оплата настраивается: платёжный шлюз ещё не подключён. Напишите на почту из раздела «Контакты» — оформим тариф вручную.';

/**
 * Текст ошибки оформления подписки по конверту нашего API:
 * 409 — тариф уже активен, 401 — сессия истекла, 422 — тариф не выбран.
 */
export function checkoutErrorMessage(error: unknown): string {
  if (!isApiError(error)) return CHECKOUT_UNAVAILABLE_MESSAGE;
  if (error.status === 409) return 'Подписка на этот тариф уже активна — обновите страницу.';
  if (error.status === 401) return 'Сессия истекла. Войдите заново по ссылке на почту и повторите оформление.';
  if (error.status === 422) return 'Тариф не выбран или недоступен. Выберите тариф из списка и повторите.';
  return CHECKOUT_UNAVAILABLE_MESSAGE;
}
