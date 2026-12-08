import { describe, expect, it } from 'vitest';
import type { ChatSocket } from '../src/lib/legacy/chat-client';
import { ChatSession } from '../src/lib/legacy/chat-client';
import type { ChatSessionStatus } from '../src/lib/legacy/chat-client';
import {
  buildHistoryUrl,
  buildSendRequest,
  chatWebSocketUrl,
  isValidPhone,
  messagesFromFrame,
  normalizePhone,
  parseHistoryPayload,
  parseRealtimeFrame,
  parseStoredPrefs,
  phoneAvatarLetter,
  readDraft,
  subscriptionFrame,
  welcomeMessage,
  CHAT_WELCOME_TEXT,
} from '../src/lib/legacy/chat-protocol';

const endpoints = {
  messagesPath: '/api/items/driver_chat_messages',
  realtimePath: '/websocket',
};

const query = { city: 'ekaterinburg', topic: 'ai95' };

class FakeSocket implements ChatSocket {
  readonly sent: string[] = [];
  closed = false;
  onopen: (() => void) | null = null;
  onmessage: ((data: string) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: (() => void) | null = null;

  constructor(readonly url: string) {}

  send(data: string): void {
    this.sent.push(data);
  }

  close(): void {
    this.closed = true;
    this.onclose?.();
  }

  open(): void {
    this.onopen?.();
  }

  emit(payload: unknown): void {
    this.onmessage?.(typeof payload === 'string' ? payload : JSON.stringify(payload));
  }
}

interface Harness {
  readonly session: ChatSession;
  readonly sockets: FakeSocket[];
  readonly requests: { readonly url: string; readonly init?: RequestInit | undefined }[];
  readonly created: ReturnType<typeof createMessages>;
  readonly statuses: ChatSessionStatus[];
}

function createMessages() {
  return [] as { id: string; text: string; author: string }[];
}

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function makeHarness(options: { readonly enabled?: boolean; readonly history?: unknown } = {}): Harness {
  const sockets: FakeSocket[] = [];
  const requests: { url: string; init?: RequestInit | undefined }[] = [];
  const created = createMessages();
  const statuses: ChatSessionStatus[] = [];
  const session = new ChatSession({
    endpoints,
    query,
    phone: () => '+79991234567',
    sessionId: 'own-session',
    enabled: options.enabled ?? true,
    callbacks: {
      onHistory: () => undefined,
      onCreated: (message) => {
        created.push({ id: message.id, text: message.text, author: message.author });
      },
      onStatus: (status) => {
        statuses.push(status);
      },
    },
    deps: {
      fetch: (url, init) => {
        requests.push({ url, init });
        return Promise.resolve(jsonResponse(options.history ?? []));
      },
      openSocket: (url) => {
        const socket = new FakeSocket(url);
        sockets.push(socket);
        return socket;
      },
      now: () => new Date('2026-12-08T10:00:00Z'),
      setTimer: () => 1,
      clearTimer: () => undefined,
    },
  });
  return { session, sockets, requests, created, statuses };
}

describe('протокол чата водителей', () => {
  it('история запрашивается фильтром по городу и каналу', () => {
    expect(buildHistoryUrl(endpoints, query)).toBe(
      '/api/items/driver_chat_messages?filter=%7B%22topic%22%3A%7B%22_eq%22%3A%22ai95%22%7D%2C%22city%22%3A%7B%22_eq%22%3A%22ekaterinburg%22%7D%7D&sort=date_created&limit=50',
    );
  });

  it('отправка идёт на ту же коллекцию с полями живого клиента', () => {
    const request = buildSendRequest(endpoints, {
      query,
      phone: '+79991234567',
      text: 'есть АИ-95 на Мельникайте?',
      sessionId: 'own-session',
      createdAt: '2026-12-08T10:00:00.000Z',
    });
    expect(request.url).toBe('/api/items/driver_chat_messages');
    expect(request.init.method).toBe('POST');
    expect(JSON.parse(String(request.init.body))).toEqual({
      phone: '+79991234567',
      text: 'есть АИ-95 на Мельникайте?',
      topic: 'ai95',
      city: 'ekaterinburg',
      sessionId: 'own-session',
      author_type: 'driver',
      date_created: '2026-12-08T10:00:00.000Z',
    });
  });

  it('история разбирается и из массива, и из конверта data', () => {
    const item = {
      id: 7,
      text: 'на Лукойле есть',
      phone: '+79990000000',
      date_created: '2026-12-08T09:00:00',
    };
    for (const payload of [[item], { data: [item] }]) {
      const messages = parseHistoryPayload(payload, '+79991234567');
      expect(messages).toHaveLength(1);
      expect(messages[0]?.author).toBe('driver');
      expect(messages[0]?.createdAt).toBe('2026-12-08T09:00:00Z');
    }
    expect(parseHistoryPayload({ data: 'мусор' }, '+79991234567')).toEqual([]);
  });

  it('свои сообщения узнаются по номеру, свои события — по сессии', () => {
    const frame = parseRealtimeFrame({
      type: 'subscription',
      uid: '1',
      event: 'create',
      data: [
        { id: 1, text: 'моё', phone: '+79991234567', sessionId: 'own-session' },
        { id: 2, text: 'чужое', phone: '+79990000000', sessionId: 'other' },
      ],
    });
    expect(frame).not.toBeNull();
    const messages = messagesFromFrame(frame!, '+79991234567', 'own-session');
    expect(messages.map((message) => message.text)).toEqual(['чужое']);
  });

  it('heartbeat и подписка разбираются, мусор игнорируется', () => {
    expect(parseRealtimeFrame('{"type":"ping"}')).toEqual({ type: 'ping' });
    expect(parseRealtimeFrame('{"type":"pong"}')).toEqual({ type: 'pong' });
    expect(parseRealtimeFrame('не json')).toBeNull();
    expect(parseRealtimeFrame('{"no":"type"}')).toBeNull();
    expect(subscriptionFrame(query, '1')).toEqual({
      type: 'subscribe',
      collection: 'driver_chat_messages',
      event: 'create',
      query: {
        filter: { topic: { _eq: 'ai95' }, city: { _eq: 'ekaterinburg' } },
        fields: ['*'],
      },
      uid: '1',
    });
  });

  it('адрес realtime строится из расположения страницы', () => {
    expect(chatWebSocketUrl({ protocol: 'https:', host: 'za-rulem.org' }, '/websocket')).toBe(
      'wss://za-rulem.org/websocket',
    );
    expect(chatWebSocketUrl({ protocol: 'http:', host: 'localhost:4395' }, 'websocket')).toBe(
      'ws://localhost:4395/websocket',
    );
  });

  it('телефон нормализуется как на живом сайте', () => {
    expect(normalizePhone('8 999 123-45-67')).toBe('+79991234567');
    expect(normalizePhone('9991234567')).toBe('+79991234567');
    expect(normalizePhone('')).toBe('');
    expect(isValidPhone('+79991234567')).toBe(true);
    expect(isValidPhone('+799912345')).toBe(false);
    expect(phoneAvatarLetter('+79991234567')).toBe('67');
  });

  it('черновик из адреса и сохранённые предпочтения проверяются', () => {
    expect(readDraft('?draft=%D0%B5%D1%81%D1%82%D1%8C%20%D0%90%D0%98-95')).toBe('есть АИ-95');
    expect(readDraft('?draft=')).toBe('');
    expect(parseStoredPrefs('{"phone":"89991234567","topic":"ai92","city":"kazan"}')).toEqual({
      phone: '+79991234567',
      topic: 'ai92',
      city: 'kazan',
    });
    expect(parseStoredPrefs('мусор')).toEqual({});
  });

  it('приветственное сообщение — текст живого чата', () => {
    expect(welcomeMessage('2026-12-08T10:00:00.000Z').text).toBe(CHAT_WELCOME_TEXT);
  });
});

describe('клиент чата без источника данных', () => {
  it('не трогает сеть, когда LEGACY_API_ORIGIN пуст', async () => {
    const harness = makeHarness({ enabled: false });
    harness.session.start();
    harness.session.stop();
    await Promise.resolve();
    expect(harness.requests).toEqual([]);
    expect(harness.sockets).toEqual([]);
    expect(harness.statuses).toEqual(['offline']);
  });
});

describe('клиент чата с источником данных', () => {
  it('грузит историю, подписывается, отвечает на ping и отправляет сообщение', async () => {
    const harness = makeHarness({
      history: [{ id: 1, text: 'на Газпромнефти пусто', phone: '+79990000000' }],
    });
    harness.session.start();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(harness.requests[0]?.url).toBe(buildHistoryUrl(endpoints, query));
    expect(harness.sockets).toHaveLength(1);
    const socket = harness.sockets[0]!;
    expect(socket.url).toBe('/websocket');

    socket.open();
    expect(JSON.parse(socket.sent[0] ?? '{}')).toMatchObject({
      type: 'subscribe',
      collection: 'driver_chat_messages',
    });

    socket.emit({
      type: 'subscription',
      uid: '1',
      event: 'create',
      data: [{ id: 2, text: 'заправился на Лукойле', phone: '+79990000000' }],
    });
    expect(harness.created).toEqual([
      { id: '2', text: 'заправился на Лукойле', author: 'driver' },
    ]);

    socket.emit({ type: 'ping' });
    expect(JSON.parse(socket.sent.at(-1) ?? '{}')).toEqual({ type: 'pong' });

    const sent = await harness.session.send('есть АИ-95 на Мельникайте?');
    expect(sent).toBe(true);
    const post = harness.requests.find((request) => request.init?.method === 'POST');
    expect(post).toBeDefined();
    expect(JSON.parse(String(post?.init?.body)).text).toBe('есть АИ-95 на Мельникайте?');
    expect(harness.statuses).toContain('live');

    harness.session.stop();
    expect(socket.closed).toBe(true);
  });

  it('падение старого API не роняет страницу: статус offline и false из send', async () => {
    const statuses: ChatSessionStatus[] = [];
    const session = new ChatSession({
      endpoints,
      query,
      phone: () => '+79991234567',
      sessionId: 'own-session',
      callbacks: {
        onHistory: () => undefined,
        onCreated: () => undefined,
        onStatus: (status) => {
          statuses.push(status);
        },
      },
      deps: {
        fetch: () => Promise.reject(new Error('ECONNREFUSED')),
        openSocket: () => {
          throw new Error('WebSocket недоступен');
        },
        now: () => new Date('2026-12-08T10:00:00Z'),
        setTimer: () => 1,
        clearTimer: () => undefined,
      },
    });
    session.start();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(statuses).toContain('offline');
    await expect(session.send('текст')).resolves.toBe(false);
    session.stop();
  });
});
