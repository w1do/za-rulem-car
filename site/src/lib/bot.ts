import { getSiteEnv } from './env';

/**
 * Бот заявок по умолчанию: ссылка на него есть в шапке, мобильном меню, hero,
 * полосе заявки и футере в любой сборке, даже если `BOT_URL` не задан.
 */
export const BOT_URL_FALLBACK = 'https://t.me/help_zarulem_bot';

/** Одна подпись на все точки входа: «Заказать в боте». */
export const BOT_CTA_LABEL = 'Заказать в боте';

/**
 * Адрес бота: `BOT_URL` из окружения, если это адрес `http(s)`; пусто или мусор —
 * фолбэк. Переменная только переопределяет адрес, но не убирает ссылку с сайта.
 */
export function botHref(): string {
  return getSiteEnv().botUrl ?? BOT_URL_FALLBACK;
}

/**
 * Короткое имя бота для подписи: `https://t.me/help_zarulem_bot` → `@help_zarulem_bot`.
 * Другой хост или пустой путь — `null`: подпись не выдумываем.
 */
export function botHandle(): string | null {
  try {
    const url = new URL(botHref());
    const name = url.pathname.replace(/^\/+|\/+$/gu, '');
    if (name === '' || !url.hostname.endsWith('t.me')) return null;
    return `@${name}`;
  } catch {
    return null;
  }
}
