/**
 * Подключение к старому бэкенду za-rulem.org (фаза 3 перепишет его — тогда
 * здесь меняются только адреса). Переменная одна: `LEGACY_API_ORIGIN`.
 *
 * Браузер ходит на те же относительные адреса, что и на живом сайте
 * (`/api/...`, `/websocket`): их отдаёт реверс-прокси, поэтому CORS и секреты
 * старого API в клиент не попадают. `LEGACY_API_ORIGIN` нужен серверу, чтобы
 * знать, что источник настроен: пусто — интерактив выключен, страница живёт.
 */
import { getSiteEnv } from '@/lib/env';

/** REST старого Directus: история и отправка сообщений чата водителей. */
export const CHAT_MESSAGES_PATH = '/api/items/driver_chat_messages';

/** Realtime старого Directus: подписка на новые сообщения чата. */
export const CHAT_REALTIME_PATH = '/websocket';

/** Публичный JSON старого сайта с АЗС города (цены, очереди, топливо). */
export const LEGACY_GAS_STATIONS_PATH = '/api/gas-stations';

export interface LegacyChatConfig {
  /** Источник старого API; `null` — переменная пуста и чат выключен. */
  readonly apiOrigin: string | null;
  readonly enabled: boolean;
  /** Относительный путь истории сообщений — его зовёт браузер. */
  readonly messagesPath: string;
  /** Относительный путь realtime — из него браузер строит `ws(s)://<host>/websocket`. */
  readonly realtimePath: string;
}

export function getLegacyChatConfig(): LegacyChatConfig {
  const apiOrigin = getSiteEnv().legacyApiOrigin;
  return {
    apiOrigin,
    enabled: apiOrigin !== null,
    messagesPath: CHAT_MESSAGES_PATH,
    realtimePath: CHAT_REALTIME_PATH,
  };
}

/** Абсолютный адрес GET-запроса к старому API; `null`, если источник не настроен. */
export function legacyApiUrl(path: string): string | null {
  const origin = getSiteEnv().legacyApiOrigin;
  if (origin === null) return null;
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}
