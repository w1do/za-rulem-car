/**
 * Транспорт чата водителей поверх протокола `chat-protocol.ts`.
 *
 * Зависимости (fetch, WebSocket, таймеры, часы) передаются снаружи: в браузере —
 * настоящие, в тестах — мок-сокет и мок-fetch. Ни одного обращения к DOM здесь
 * нет, поэтому остров без `LEGACY_API_ORIGIN` не падает, а просто не стартует.
 */
import {
  buildHistoryUrl,
  buildSendRequest,
  CHAT_REFRESH_INTERVAL_MS,
  CHAT_RECONNECT_DELAY_MS,
  chatWebSocketUrl,
  messagesFromFrame,
  parseHistoryPayload,
  parseRealtimeFrame,
  subscriptionFrame,
} from './chat-protocol';
import type { ChatEndpoints, ChatMessage, ChatQuery } from './chat-protocol';

export type ChatSessionStatus = 'idle' | 'loading' | 'live' | 'offline';

/** Минимальный сокет: браузерный `WebSocket` приводится к нему в `browserDeps()`. */
export interface ChatSocket {
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((data: string) => void) | null;
  onerror: (() => void) | null;
  onclose: (() => void) | null;
}

export interface ChatClientDeps {
  readonly fetch: (url: string, init?: RequestInit) => Promise<Response>;
  readonly openSocket: (url: string) => ChatSocket;
  readonly now: () => Date;
  readonly setTimer: (handler: () => void, timeoutMs: number) => unknown;
  readonly clearTimer: (handle: unknown) => void;
}

export interface ChatSessionCallbacks {
  readonly onHistory: (messages: readonly ChatMessage[]) => void;
  readonly onCreated: (message: ChatMessage) => void;
  readonly onStatus: (status: ChatSessionStatus, error: string | null) => void;
}

export interface ChatSessionOptions {
  readonly endpoints: ChatEndpoints;
  readonly query: ChatQuery;
  readonly phone: () => string;
  readonly sessionId: string;
  readonly callbacks: ChatSessionCallbacks;
  /** `false`, когда `LEGACY_API_ORIGIN` пуст: сессия не делает ни одного запроса. */
  readonly enabled?: boolean;
  readonly deps?: Partial<ChatClientDeps>;
}

const ERROR_TEXT = 'Чат временно недоступен. Попробуйте обновить страницу позже.';

function defaultSocket(url: string): ChatSocket {
  const socket = new WebSocket(url);
  const wrapper: ChatSocket = {
    send: (data) => {
      socket.send(data);
    },
    close: () => {
      socket.close();
    },
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
  };
  socket.addEventListener('open', () => wrapper.onopen?.());
  socket.addEventListener('message', (event: MessageEvent) => {
    if (typeof event.data === 'string') wrapper.onmessage?.(event.data);
  });
  socket.addEventListener('error', () => wrapper.onerror?.());
  socket.addEventListener('close', () => wrapper.onclose?.());
  return wrapper;
}

function browserDeps(): ChatClientDeps {
  return {
    fetch: (url, init) => fetch(url, init),
    openSocket: defaultSocket,
    now: () => new Date(),
    setTimer: (handler, timeoutMs) => globalThis.setTimeout(handler, timeoutMs),
    clearTimer: (handle) => {
      globalThis.clearTimeout(handle as ReturnType<typeof globalThis.setTimeout>);
    },
  };
}

function socketUrl(realtimePath: string): string {
  const location = globalThis.location;
  if (location === undefined) return realtimePath;
  return chatWebSocketUrl(location, realtimePath);
}

export class ChatSession {
  private readonly endpoints: ChatEndpoints;
  private readonly phone: () => string;
  private readonly sessionId: string;
  private readonly callbacks: ChatSessionCallbacks;
  private readonly deps: ChatClientDeps;
  private query: ChatQuery;
  private readonly enabled: boolean;
  private socket: ChatSocket | null = null;
  private reconnectTimer: unknown = null;
  private refreshTimer: unknown = null;
  private stopped = false;
  private readonly uid = '1';

  constructor(options: ChatSessionOptions) {
    this.endpoints = options.endpoints;
    this.query = options.query;
    this.phone = options.phone;
    this.sessionId = options.sessionId;
    this.callbacks = options.callbacks;
    this.enabled = options.enabled ?? true;
    this.deps = { ...browserDeps(), ...options.deps };
  }

  start(): void {
    this.stopped = false;
    if (!this.enabled) {
      // Источник старого API не настроен: ни fetch, ни WebSocket не трогаем.
      this.callbacks.onStatus('offline', null);
      return;
    }
    void this.loadHistory();
    this.connect();
  }

  stop(): void {
    this.stopped = true;
    if (this.reconnectTimer !== null) this.deps.clearTimer(this.reconnectTimer);
    if (this.refreshTimer !== null) this.deps.clearTimer(this.refreshTimer);
    this.reconnectTimer = null;
    this.refreshTimer = null;
    try {
      this.socket?.close();
    } catch {
      // Сокет уже закрыт — это не ошибка страницы.
    }
    this.socket = null;
  }

  /** Смена канала: история перезагружается, подписка переоформляется. */
  setQuery(query: ChatQuery): void {
    if (query.city === this.query.city && query.topic === this.query.topic) return;
    this.query = query;
    try {
      this.socket?.close();
    } catch {
      // Закрытие старой подписки не должно ломать смену канала.
    }
    this.socket = null;
    void this.loadHistory();
    this.connect();
  }

  async loadHistory(): Promise<void> {
    this.callbacks.onStatus('loading', null);
    const url = buildHistoryUrl(this.endpoints, this.query);
    const requested = this.query;
    try {
      const response = await this.deps.fetch(url, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload: unknown = await response.json();
      // Пока шёл запрос, канал могли переключить — устаревший ответ не рисуем.
      if (requested.city !== this.query.city || requested.topic !== this.query.topic) return;
      this.callbacks.onHistory(parseHistoryPayload(payload, this.phone()));
      this.callbacks.onStatus(this.socket === null ? 'offline' : 'live', null);
    } catch {
      this.callbacks.onStatus('offline', ERROR_TEXT);
    }
  }

  /** Отправка сообщения; при ошибке возвращает `false` и не теряет текст. */
  async send(text: string): Promise<boolean> {
    const body = text.trim();
    if (body === '') return false;
    const request = buildSendRequest(this.endpoints, {
      query: this.query,
      phone: this.phone(),
      text: body,
      sessionId: this.sessionId,
      createdAt: this.deps.now().toISOString(),
    });
    try {
      const response = await this.deps.fetch(request.url, request.init);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      await this.loadHistory();
      return true;
    } catch {
      return false;
    }
  }

  private connect(): void {
    if (this.stopped) return;
    let socket: ChatSocket;
    try {
      socket = this.deps.openSocket(socketUrl(this.endpoints.realtimePath));
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.socket = socket;
    socket.onopen = () => {
      this.callbacks.onStatus('live', null);
      this.subscribe(socket);
    };
    socket.onmessage = (data) => {
      this.handleFrame(socket, data);
    };
    socket.onerror = () => {
      this.callbacks.onStatus('offline', null);
    };
    socket.onclose = () => {
      if (this.socket === socket) this.socket = null;
      this.callbacks.onStatus('offline', null);
      this.scheduleReconnect();
    };
    this.startRefreshFallback();
  }

  private subscribe(socket: ChatSocket): void {
    const frame = subscriptionFrame(this.query, this.uid);
    try {
      socket.send(JSON.stringify(frame));
    } catch {
      this.callbacks.onStatus('offline', null);
    }
  }

  private handleFrame(socket: ChatSocket, data: string): void {
    const frame = parseRealtimeFrame(data);
    if (frame === null) return;
    if (frame.type === 'ping') {
      try {
        socket.send(JSON.stringify({ type: 'pong' }));
      } catch {
        this.callbacks.onStatus('offline', null);
      }
      return;
    }
    for (const message of messagesFromFrame(frame, this.phone(), this.sessionId)) {
      this.callbacks.onCreated(message);
    }
  }

  /**
   * Живой клиент дополнительно перечитывает историю каждые 7 секунд: realtime
   * старого API может молча отвалиться, а лента остаться пустой.
   */
  private startRefreshFallback(): void {
    if (this.refreshTimer !== null) return;
    const tick = (): void => {
      if (this.stopped) return;
      if (this.socket === null) void this.loadHistory();
      this.refreshTimer = this.deps.setTimer(tick, CHAT_REFRESH_INTERVAL_MS);
    };
    this.refreshTimer = this.deps.setTimer(tick, CHAT_REFRESH_INTERVAL_MS);
  }

  private scheduleReconnect(): void {
    if (this.stopped || this.reconnectTimer !== null) return;
    this.reconnectTimer = this.deps.setTimer(() => {
      this.reconnectTimer = null;
      if (!this.stopped) this.connect();
    }, CHAT_RECONNECT_DELAY_MS);
  }
}
