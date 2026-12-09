import { isApiError } from './errors';

export interface ApiNotice {
  readonly title: string;
  readonly message: string;
  /** Куда вести повтор: адрес страницы или кнопка «назад в каталог». */
  readonly retryHref: string;
  readonly loginHref: string | null;
}

/**
 * Понятный экран вместо падения: статусы API разводятся по смыслу,
 * 402 и 403 — разные ситуации (подписка против верификации).
 */
export function apiNotice(error: unknown, retryHref: string): ApiNotice {
  if (!isApiError(error)) {
    return {
      title: 'Что-то пошло не так',
      message: 'Не удалось получить данные. Попробуйте обновить страницу.',
      retryHref,
      loginHref: null,
    };
  }

  if (error.code === 'not_configured') {
    return {
      title: 'Сервис ещё не подключён',
      message: 'Адрес API не задан в настройках сайта. Каталог исполнителей и кабинеты временно недоступны.',
      retryHref,
      loginHref: null,
    };
  }

  switch (error.status) {
    case 0:
      return {
        title: 'Сервис недоступен',
        message:
          error.code === 'timeout'
            ? 'API не ответил вовремя. Попробуйте ещё раз через минуту.'
            : 'Нет связи с API. Проверьте соединение и повторите попытку.',
        retryHref,
        loginHref: null,
      };
    case 401:
      return {
        title: 'Нужно войти',
        message: 'Сессия истекла или вход не выполнен. Войдите по ссылке на почту и вернитесь.',
        retryHref,
        loginHref: `/login?next=${encodeURIComponent(retryHref)}`,
      };
    case 402:
      return {
        title: 'Нужна подписка исполнителя',
        message: 'Лента заявок и отклики открыты на активном тарифе. Проверьте подписку в кабинете.',
        retryHref,
        loginHref: null,
      };
    case 403:
      return {
        title: 'Нет доступа',
        message: error.message || 'Недостаточно прав для этого действия.',
        retryHref,
        loginHref: null,
      };
    case 404:
      return {
        title: 'Не найдено',
        message: 'Запись не существует или больше недоступна.',
        retryHref,
        loginHref: null,
      };
    case 409:
      return {
        title: 'Действие уже неактуально',
        message: error.message || 'Заявка или отклик уже изменились. Обновите страницу.',
        retryHref,
        loginHref: null,
      };
    case 422:
      return {
        title: 'Проверьте поля',
        message: error.message || 'В запросе есть некорректные значения.',
        retryHref,
        loginHref: null,
      };
    case 429:
      return {
        title: 'Слишком много запросов',
        message:
          error.retryAfterSeconds === null
            ? 'Подождите немного и попробуйте снова.'
            : `Повторите через ${String(error.retryAfterSeconds)} с.`,
        retryHref,
        loginHref: null,
      };
    default:
      return {
        title: 'Ошибка на сервере',
        message:
          error.status >= 500
            ? 'API ответил ошибкой. Мы уже видим проблему — попробуйте позже.'
            : error.message,
        retryHref,
        loginHref: null,
      };
  }
}

/** Короткий текст для неудачного действия в кабинете: сначала ошибки полей, потом общий. */
export function actionErrorMessage(error: unknown): string {
  if (!isApiError(error)) return 'Не удалось выполнить действие. Попробуйте ещё раз.';
  const fields = Object.entries(error.fieldErrors);
  if (fields.length > 0) {
    return fields.map(([field, message]) => `${field}: ${message.toLowerCase()}`).join('; ');
  }
  if (error.status === 0) return 'API недоступен, повторите позже.';
  if (error.status === 429) return 'Слишком много запросов, подождите минуту.';
  return error.message;
}
