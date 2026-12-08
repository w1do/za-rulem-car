import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChatSession } from '@/lib/legacy/chat-client';
import type { ChatSessionStatus } from '@/lib/legacy/chat-client';
import { CHAT_TOPICS, findChatTopic, isChatTopic } from '@/lib/legacy/dictionaries';
import type { ChatTopicId } from '@/lib/legacy/dictionaries';
import { routes } from '@/lib/routes';
import {
  CHAT_STORAGE_KEY,
  isValidPhone,
  normalizePhone,
  parseStoredPrefs,
  phoneAvatarLetter,
  readDraft,
  welcomeMessage,
} from '@/lib/legacy/chat-protocol';
import type { ChatMessage } from '@/lib/legacy/chat-protocol';
import './ChatThread.css';

export interface ChatThreadProps {
  /** Слаг города: он уходит в старый API как `city`. */
  readonly citySlug: string;
  readonly cityName: string;
  /** `light` — блок на городской странице, `app` — полноэкранный `/chat`. */
  readonly variant: 'light' | 'app';
  /** Канал по умолчанию: со страницы марки топлива приходит `ai92` и т.п. */
  readonly initialTopic?: ChatTopicId;
  /** Пусто в `LEGACY_API_ORIGIN` — чат закрыт: остров объясняет это и ведёт на форму заявки. */
  readonly enabled: boolean;
  /** Адреса старого API в браузере — относительные, их отдаёт реверс-прокси. */
  readonly messagesPath: string;
  readonly realtimePath: string;
  /** Список городов для переключателя (полноэкранный вариант). */
  readonly cities?: readonly { readonly slug: string; readonly name: string }[];
}

const OFFLINE_TEXT =
  'Чат закрыт: сервер сообщений старого сайта больше не работает, переписка и вход недоступны. Цены на бензин, очереди и техпомощь на сайте работают как обычно — заявку на помощь можно оставить в форме.';

function randomId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Ниже — запасной вариант для браузеров без randomUUID.
  }
  return `${String(Date.now())}-${Math.random().toString(16).slice(2)}`;
}

interface ChatPrefs {
  readonly phone: string;
  readonly topic: ChatTopicId;
  readonly city: string;
}

function storedPrefs(): ChatPrefs {
  if (typeof window === 'undefined') return { phone: '', topic: 'general', city: '' };
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
  } catch {
    raw = null;
  }
  const parsed = parseStoredPrefs(raw);
  const topic = parsed.topic ?? '';
  return {
    phone: parsed.phone ?? '',
    topic: isChatTopic(topic) ? topic : 'general',
    city: parsed.city ?? '',
  };
}

function persist(prefs: ChatPrefs): void {
  try {
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Приватный режим браузера: чат работает, просто не помнит номер.
  }
}

function timeLabel(value: string | null): string {
  if (value === null) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function statusNote(status: ChatMessage['status']): string {
  return status === 'sending' ? ' · отправляется' : status === 'error' ? ' · ошибка' : '';
}

/** Чат водителей: лента, каналы топлива и номер телефона — как на живом сайте. */
export default function ChatThread({
  citySlug,
  cityName,
  variant,
  initialTopic = 'general',
  enabled,
  messagesPath,
  realtimePath,
  cities = [],
}: ChatThreadProps) {
  const stored = useMemo(storedPrefs, []);
  const [phone, setPhone] = useState(stored.phone);
  const [topic, setTopic] = useState<ChatTopicId>(initialTopic);
  const [city, setCity] = useState(stored.city === '' ? citySlug : stored.city);
  const [joined, setJoined] = useState(stored.phone !== '');
  const [messages, setMessages] = useState<readonly ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<ChatSessionStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const sessionId = useMemo(randomId, []);
  const sessionRef = useRef<ChatSession | null>(null);
  const phoneRef = useRef(phone);
  const queryRef = useRef<{ city: string; topic: ChatTopicId }>({ city, topic });
  phoneRef.current = phone;
  queryRef.current = { city, topic };

  const endpoints = useMemo(
    () => ({ messagesPath, realtimePath }),
    [messagesPath, realtimePath],
  );

  useEffect(() => {
    setText(readDraft(window.location.search));
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const query = { city, topic };
    const session = new ChatSession({
      endpoints,
      query,
      phone: () => phoneRef.current,
      sessionId,
      enabled,
      callbacks: {
        onHistory: (history) => {
          setMessages([welcomeMessage(new Date().toISOString()), ...history]);
        },
        onCreated: (message) => {
          setMessages((current) =>
            current.some((item) => item.id === message.id) ? current : [...current, message],
          );
        },
        onStatus: (next, nextError) => {
          setStatus(next);
          setError(nextError);
        },
      },
    });
    sessionRef.current = session;
    session.start();
    return () => {
      session.stop();
      sessionRef.current = null;
    };
  }, [enabled, endpoints, city, topic, sessionId]);

  const changeTopic = useCallback((next: ChatTopicId) => {
    setTopic(next);
    persist({ phone: phoneRef.current, topic: next, city: queryRef.current.city });
  }, []);

  const changeCity = useCallback((next: string) => {
    setCity(next);
    persist({ phone: phoneRef.current, topic: queryRef.current.topic, city: next });
  }, []);

  const join = useCallback((raw: string) => {
    const normalized = normalizePhone(raw);
    if (!isValidPhone(normalized)) {
      setError('Укажи номер из 11 цифр.');
      return;
    }
    setPhone(normalized);
    setJoined(true);
    setError(null);
    persist({ phone: normalized, topic: queryRef.current.topic, city: queryRef.current.city });
  }, []);

  const send = useCallback(
    async (value: string) => {
      const body = value.trim();
      if (body === '' || !joined) return;
      const optimistic: ChatMessage = {
        id: randomId(),
        text: body,
        author: 'me',
        createdAt: new Date().toISOString(),
        status: 'sending',
      };
      setMessages((current) => [...current, optimistic]);
      setText('');
      const session = sessionRef.current;
      const ok = session === null ? false : await session.send(body);
      setMessages((current) =>
        current.map((item) =>
          item.id === optimistic.id ? { ...item, status: ok ? 'sent' : 'error' } : item,
        ),
      );
      if (!ok) setError('Сообщение не отправлено. Попробуй ещё раз.');
    },
    [joined],
  );

  if (!enabled) {
    return (
      <div className={variant === 'app' ? 'dc dc--app dc--offline' : 'dc dc--light dc--offline'}>
        <p className="dc-offline" role="status">
          {OFFLINE_TEXT}
        </p>
        <p className="dc-offline">
          <a className="dc-offline__cta" href={routes.contacts()}>
            Оставить заявку на помощь
          </a>
        </p>
      </div>
    );
  }

  const channel = findChatTopic(topic) ?? CHAT_TOPICS[0]!;
  const cityOptions =
    cities.length > 0 ? cities : [{ slug: citySlug, name: cityName }];

  const thread = (
    <div className="dc-thread" role="log" aria-live="polite" aria-label={`Чат водителей ${cityName}`}>
      {messages.map((message) =>
        message.author === 'system' ? (
          <p className="dc-msg dc-msg--system" key={message.id}>
            {message.text}
          </p>
        ) : (
          <div className={`dc-msg dc-msg--${message.author}`} key={message.id}>
            <div className="dc-bubble">
              {message.author !== 'me' ? <b>Участник</b> : null}
              <p>{message.text}</p>
              <small>
                {timeLabel(message.createdAt)}
                {statusNote(message.status)}
              </small>
            </div>
          </div>
        ),
      )}
      {status === 'offline' && messages.length === 0 ? (
        <p className="dc-msg dc-msg--system">
          Не удалось загрузить сообщения. Попробуйте обновить страницу.
        </p>
      ) : null}
    </div>
  );

  const compose = (
    <form
      className="dc-compose"
      onSubmit={(event) => {
        event.preventDefault();
        void send(text);
      }}
    >
      <input
        className="dc-input"
        aria-label="Сообщение"
        placeholder={joined ? channel.placeholder : 'Войдите, чтобы написать в чат'}
        value={text}
        disabled={!joined}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <button className="dc-button" type="submit" aria-label="Отправить сообщение" disabled={!joined}>
        ➤
      </button>
    </form>
  );

  if (!joined) {
    return (
      <div className={`dc ${variant === 'app' ? 'dc--app' : 'dc--light'} dc--login`}>
        <form
          className="dc-login"
          onSubmit={(event) => {
            event.preventDefault();
            join(phone);
          }}
        >
          <span className="dc-badge" aria-hidden="true">
            ⛽
          </span>
          <span className="dc-subtitle">Чат водителей</span>
          <h3>Укажи номер — и сразу в чат</h3>
          <p>
            Живой чат, где водители подсказывают друг другу, где сейчас есть топливо и какие
            очереди на АЗС. Пароль и код из SMS не нужны — номер хранится только на этом
            устройстве.
          </p>
          <label htmlFor={`dc-phone-${variant}`}>Номер телефона</label>
          <div className="dc-login__row">
            <input
              className="dc-input"
              id={`dc-phone-${variant}`}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+7 999 000-00-00"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
              }}
              required
            />
            <button className="dc-button" type="submit">
              Войти в чат
            </button>
          </div>
          {error !== null ? (
            <div className="dc-alert" role="alert">
              {error}
            </div>
          ) : null}
          <small className="dc-note">
            Отправляя номер, я принимаю <a href="/privacy-policy">политику конфиденциальности</a>.
          </small>
        </form>
        {thread}
      </div>
    );
  }

  if (variant === 'app') {
    return (
      <div className="dc dc--app">
        <aside className="dc-aside">
          <div className="dc-profile">
            <span className="dc-avatar" aria-hidden="true">
              {phoneAvatarLetter(phone)}
            </span>
            <div>
              <strong>{phone}</strong>
              <span className="dc-status">
                <i aria-hidden="true" /> на связи
              </span>
            </div>
          </div>
          <label className="dc-label" htmlFor="dc-city">
            Город
          </label>
          <select
            className="dc-input"
            id="dc-city"
            value={city}
            onChange={(event) => {
              changeCity(event.target.value);
            }}
          >
            {cityOptions.map((option) => (
              <option value={option.slug} key={option.slug}>
                {option.name}
              </option>
            ))}
          </select>
          <span className="dc-label">Каналы топлива</span>
          <div className="dc-channels" role="tablist" aria-label="Каналы чата">
            {CHAT_TOPICS.map((item) => (
              <button
                type="button"
                role="tab"
                aria-selected={item.id === topic}
                className={item.id === topic ? 'dc-channel is-active' : 'dc-channel'}
                onClick={() => {
                  changeTopic(item.id);
                }}
                key={item.id}
              >
                <strong>{item.title}</strong>
                <span>{item.hint}</span>
              </button>
            ))}
          </div>
          <a className="dc-button dc-link" href="/chat">
            приложение
          </a>
        </aside>
        <section className="dc-main">
          <header className="dc-head">
            <div>
              <strong>{channel.title}</strong>
              <span className="dc-status">
                <i aria-hidden="true" /> {cityName} · сообщения обновляются автоматически
              </span>
            </div>
          </header>
          {thread}
          {error !== null ? (
            <div className="dc-alert" role="alert">
              {error}
            </div>
          ) : null}
          {compose}
        </section>
      </div>
    );
  }

  return (
    <section className="dc dc--light" aria-label={`Чат водителей ${cityName}`}>
      <header className="dc-head">
        <div>
          <strong>Чат водителей</strong>
          <span className="dc-status">
            <i aria-hidden="true" /> {cityName} · сообщения обновляются автоматически
          </span>
        </div>
        <a href={`/chat?city=${encodeURIComponent(city)}&topic=${topic}`}>Открыть полностью</a>
      </header>
      <div className="dc-tabs" role="tablist" aria-label="Категории чата">
        {CHAT_TOPICS.map((item) => (
          <button
            type="button"
            role="tab"
            aria-selected={item.id === topic}
            className={item.id === topic ? 'is-active' : undefined}
            onClick={() => {
              changeTopic(item.id);
            }}
            key={item.id}
          >
            {item.title}
          </button>
        ))}
      </div>
      {thread}
      {error !== null ? (
        <div className="dc-alert" role="alert">
          {error}
        </div>
      ) : null}
      {compose}
    </section>
  );
}
