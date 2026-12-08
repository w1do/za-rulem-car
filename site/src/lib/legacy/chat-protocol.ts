/**
 * Протокол чата водителей, восстановленный из бандлов живого сайта
 * (`_astro/ChatThread.*.js`, `_astro/chatPrefs.*.js`, `_astro/LightChatPage.*.js`).
 *
 * Старый чат работает на Directus: коллекция `driver_chat_messages`, REST
 * `/items/driver_chat_messages` и realtime `/websocket` (JSON-кадры
 * `subscribe` / `subscription`, heartbeat `ping` → `pong`, режим авторизации
 * `public` — токена нет). Здесь только чистые функции без DOM: их проверяют
 * тесты, а транспортом занимается `chat-client.ts`.
 */

export const CHAT_MESSAGE_COLLECTION = 'driver_chat_messages';
export const CHAT_HISTORY_LIMIT = 50;
export const CHAT_PHONE_DIGITS = 11;
export const CHAT_STORAGE_KEY = 'za-rulem-driver-chat';
export const CHAT_DRAFT_LIMIT = 500;
export const CHAT_RECONNECT_DELAY_MS = 3000;
export const CHAT_REFRESH_INTERVAL_MS = 7000;

/** Текст первого сообщения — как на живом сайте. */
export const CHAT_WELCOME_TEXT =
  'Чат открыт. Напиши, где сейчас есть топливо или что ищешь: район, АЗС, марку — АИ-92, АИ-95 или ДТ. Здесь водители подсказывают друг другу актуальную обстановку.';

export type ChatAuthor = 'me' | 'driver' | 'system';
export type ChatMessageStatus = 'sent' | 'sending' | 'error';

export interface ChatMessage {
  readonly id: string;
  readonly text: string;
  readonly author: ChatAuthor;
  /** Время сообщения в ISO или `null`, если старый API его не отдал. */
  readonly createdAt: string | null;
  readonly status: ChatMessageStatus;
}

/** Канал чата в терминах старого API: город + тема (`general`, `ai95`, …). */
export interface ChatQuery {
  readonly city: string;
  readonly topic: string;
}

export interface ChatEndpoints {
  readonly messagesPath: string;
  readonly realtimePath: string;
}

/** Сообщение старого API (поля Directus, которые использует клиент). */
export interface LegacyChatItem {
  readonly id: string | number;
  readonly text: string;
  readonly phone?: string | null;
  readonly author_type?: string | null;
  readonly date_created?: string | null;
  readonly sessionId?: string | null;
  readonly topic?: string | null;
  readonly city?: string | null;
}

export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('9')) digits = `7${digits}`;
  digits = digits.slice(0, CHAT_PHONE_DIGITS);
  if (digits === '') return '';
  return `+${digits.startsWith('8') ? `7${digits.slice(1)}` : digits}`;
}

export function isValidPhone(phone: string): boolean {
  return phone.replace(/\D/g, '').length === CHAT_PHONE_DIGITS;
}

/** Аватар без имени: две последние цифры номера, как на живом сайте. */
export function phoneAvatarLetter(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits === '' ? 'Я' : digits.slice(-2);
}

/** Дата старого API без зоны трактуется как UTC — иначе Safari молчит. */
export function normalizeTimestamp(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null;
  return /(Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`;
}

export function chatFilter(query: ChatQuery): Record<string, unknown> {
  return { topic: { _eq: query.topic }, city: { _eq: query.city } };
}

/** `GET /api/items/driver_chat_messages` — история канала, старые сообщения первыми. */
export function buildHistoryUrl(endpoints: ChatEndpoints, query: ChatQuery): string {
  const params = new URLSearchParams();
  params.set('filter', JSON.stringify(chatFilter(query)));
  params.set('sort', 'date_created');
  params.set('limit', String(CHAT_HISTORY_LIMIT));
  return `${endpoints.messagesPath}?${params.toString()}`;
}

export interface SendMessageInput {
  readonly query: ChatQuery;
  readonly phone: string;
  readonly text: string;
  readonly sessionId: string;
  readonly createdAt: string;
}

/** `POST /api/items/driver_chat_messages` — тело ровно как у живого клиента. */
export function buildSendRequest(
  endpoints: ChatEndpoints,
  input: SendMessageInput,
): { readonly url: string; readonly init: RequestInit } {
  return {
    url: endpoints.messagesPath,
    init: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: input.phone,
        text: input.text,
        topic: input.query.topic,
        city: input.query.city,
        sessionId: input.sessionId,
        author_type: 'driver',
        date_created: input.createdAt,
      }),
    },
  };
}

export function messageFromItem(item: LegacyChatItem, ownPhone: string): ChatMessage {
  return {
    id: String(item.id),
    text: item.text,
    author: item.phone !== null && item.phone !== undefined && item.phone === ownPhone ? 'me' : 'driver',
    createdAt: normalizeTimestamp(item.date_created),
    status: 'sent',
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toItem(value: unknown): LegacyChatItem | null {
  if (!isRecord(value)) return null;
  const id = value['id'];
  const text = value['text'];
  if ((typeof id !== 'string' && typeof id !== 'number') || typeof text !== 'string') return null;
  const phone = value['phone'];
  return {
    id,
    text,
    phone: typeof phone === 'string' ? phone : null,
    author_type: typeof value['author_type'] === 'string' ? value['author_type'] : null,
    date_created: typeof value['date_created'] === 'string' ? value['date_created'] : null,
    sessionId: typeof value['sessionId'] === 'string' ? value['sessionId'] : null,
  };
}

/**
 * Разбор ответа истории: старый API отдаёт либо массив, либо конверт `{data: […]}`,
 * в зависимости от того, что вернул прокси. Неизвестные элементы пропускаются.
 */
export function parseHistoryPayload(payload: unknown, ownPhone: string): ChatMessage[] {
  const list = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload['data'])
      ? payload['data']
      : [];
  const messages: ChatMessage[] = [];
  for (const value of list) {
    const item = toItem(value);
    if (item !== null) messages.push(messageFromItem(item, ownPhone));
  }
  return messages;
}

export function welcomeMessage(createdAt: string): ChatMessage {
  return { id: 'welcome', text: CHAT_WELCOME_TEXT, author: 'system', createdAt, status: 'sent' };
}

/** Черновик сообщения из `?draft=` — так ссылки с карты АЗС открывают готовый вопрос. */
export function readDraft(search: string): string {
  const value = new URLSearchParams(search).get('draft')?.trim() ?? '';
  return value.slice(0, CHAT_DRAFT_LIMIT);
}

export type RealtimeFrame =
  | { readonly type: 'ping' }
  | { readonly type: 'pong' }
  | { readonly type: 'subscribe'; readonly uid: string; readonly collection: string; readonly event: string; readonly query: Record<string, unknown> }
  | { readonly type: 'unsubscribe'; readonly uid: string }
  | { readonly type: 'subscription'; readonly uid: string; readonly event: string; readonly data: readonly unknown[] }
  | { readonly type: 'auth'; readonly access_token: string }
  | { readonly type: 'unknown' };

export function subscriptionFrame(query: ChatQuery, uid: string): RealtimeFrame {
  return {
    type: 'subscribe',
    collection: CHAT_MESSAGE_COLLECTION,
    event: 'create',
    query: { filter: chatFilter(query), fields: ['*'] },
    uid,
  };
}

function isFrameCandidate(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && typeof value['type'] === 'string';
}

/** Разбор кадра realtime: `ping`, `subscription` и служебные ответы старого API. */
export function parseRealtimeFrame(raw: unknown): RealtimeFrame | null {
  let value: unknown = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!isFrameCandidate(value)) return null;
  const type = value['type'];
  if (type === 'ping') return { type: 'ping' };
  if (type === 'pong') return { type: 'pong' };
  if (type === 'subscription') {
    const uid = value['uid'];
    if (typeof uid !== 'string') return null;
    const data = value['data'];
    return {
      type: 'subscription',
      uid,
      event: typeof value['event'] === 'string' ? value['event'] : 'create',
      data: Array.isArray(data) ? data : data === undefined ? [] : [data],
    };
  }
  if (type === 'subscribe') {
    const uid = value['uid'];
    if (typeof uid !== 'string') return null;
    return {
      type: 'subscribe',
      uid,
      collection: typeof value['collection'] === 'string' ? value['collection'] : CHAT_MESSAGE_COLLECTION,
      event: typeof value['event'] === 'string' ? value['event'] : 'create',
      query: isRecord(value['query']) ? value['query'] : {},
    };
  }
  if (type === 'auth') return { type: 'auth', access_token: '' };
  if (type === 'unsubscribe') {
    const uid = value['uid'];
    return typeof uid === 'string' ? { type: 'unsubscribe', uid } : { type: 'unknown' };
  }
  return { type: 'unknown' };
}

/** Новые сообщения из кадра подписки, кроме собственных (по `sessionId`). */
export function messagesFromFrame(
  frame: RealtimeFrame,
  ownPhone: string,
  ownSessionId: string,
): ChatMessage[] {
  if (frame.type !== 'subscription' || frame.event !== 'create') return [];
  const messages: ChatMessage[] = [];
  for (const value of frame.data) {
    const item = toItem(value);
    if (item === null) continue;
    if (item.sessionId !== null && item.sessionId !== undefined && item.sessionId === ownSessionId) {
      continue;
    }
    messages.push(messageFromItem(item, ownPhone));
  }
  return messages;
}

/** Абсолютный адрес realtime из расположения страницы: `wss://<host>/websocket`. */
export function chatWebSocketUrl(origin: { readonly protocol: string; readonly host: string }, path: string): string {
  const scheme = origin.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${scheme}//${origin.host}${path.startsWith('/') ? path : `/${path}`}`;
}

export interface StoredChatPrefs {
  readonly phone: string;
  readonly topic: string;
  readonly city: string;
}

/** Предпочтения чата из localStorage — с валидацией, чтобы мусор не сломал вход. */
export function parseStoredPrefs(raw: string | null): Partial<StoredChatPrefs> {
  if (raw === null) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!isRecord(parsed)) return {};
  const result: { phone?: string; topic?: string; city?: string } = {};
  const phone = parsed['phone'];
  if (typeof phone === 'string') {
    const normalized = normalizePhone(phone);
    if (isValidPhone(normalized)) result.phone = normalized;
  }
  const topic = parsed['topic'];
  if (typeof topic === 'string') result.topic = topic;
  const city = parsed['city'];
  if (typeof city === 'string' && /^[a-z0-9-]{2,50}$/.test(city)) result.city = city;
  return result;
}
