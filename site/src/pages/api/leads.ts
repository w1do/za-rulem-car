import type { APIRoute } from 'astro';
import { getSiteEnv } from '@/lib/env';

/**
 * Приём заявок нового сайта: тело проверяется по контракту формы
 * (`_astro/submitLead.*.js`) и уходит в публичный приём заявок платформы w1do
 * (`POST ${W1DO_BASE_URL}/api/v1/leads`, заголовок `X-Api-Key` проекта).
 * Ключ и адрес платформы живут только на сервере: в браузер они не попадают.
 * Персональные данные и ключи не логируются: в консоль попадает только статус.
 */

const MAX_BODY_BYTES = 16 * 1024;
const MAX_DETAILS_BYTES = 8 * 1024;
const UPSTREAM_TIMEOUT_MS = 8000;

/** Публичный приём заявок платформы: `POST /api/v1/leads` отвечает 201 `{id}`. */
const LEADS_PATH = '/api/v1/leads';

const SOURCE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface LeadPayload {
  readonly source: string;
  readonly requestId: string;
  readonly subject: string;
  readonly message: string;
  readonly phone: string;
  readonly email: string | null;
  readonly telegram: string | null;
  readonly pageUrl: string | null;
  readonly details: Record<string, unknown>;
  /** Ловушка для роботов: заполненное поле гасит отправку без ошибки. */
  readonly honeypot: string | null;
}

type Parsed = { readonly ok: true; readonly payload: LeadPayload } | { readonly ok: false; readonly message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown, field: string, min: number, max: number): string {
  if (typeof value !== 'string') throw new LeadFieldError(field, 'ожидается строка');
  const text = value.trim();
  if (text.length < min || text.length > max) throw new LeadFieldError(field, `длина от ${min} до ${max} знаков`);
  return text;
}

function readOptional(value: unknown, field: string, max: number): string | null {
  if (value === null || value === undefined || value === '') return null;
  return readString(value, field, 1, max);
}

class LeadFieldError extends Error {
  readonly field: string;

  constructor(field: string, problem: string) {
    super(`Поле «${field}»: ${problem}`);
    this.name = 'LeadFieldError';
    this.field = field;
  }
}

/** Разбор и нормализация тела: лишние ключи отбрасываются, значения обрезаются по лимитам. */
export function parseLeadPayload(body: unknown): Parsed {
  if (!isRecord(body)) return { ok: false, message: 'Тело запроса должно быть объектом JSON.' };
  try {
    const source = readString(body['source'], 'source', 1, 64);
    if (!SOURCE_PATTERN.test(source)) return { ok: false, message: 'Поле «source»: недопустимый формат.' };

    const requestId = readString(body['requestId'], 'requestId', 1, 128);
    const subject = readString(body['subject'], 'subject', 1, 300);
    const message = readString(body['message'], 'message', 1, 5000);
    const phone = readString(body['phone'], 'phone', 5, 40);
    const email = readOptional(body['email'], 'email', 254);
    if (email !== null && !EMAIL_PATTERN.test(email)) return { ok: false, message: 'Поле «email»: недопустимый адрес.' };
    const telegram = readOptional(body['telegram'], 'telegram', 200);

    const pageUrl = readOptional(body['pageUrl'], 'pageUrl', 2048);
    if (pageUrl !== null && !/^https?:\/\//.test(pageUrl)) {
      return { ok: false, message: 'Поле «pageUrl»: ожидается адрес http(s).' };
    }

    const rawDetails = body['details'];
    if (rawDetails !== undefined && rawDetails !== null && !isRecord(rawDetails)) {
      return { ok: false, message: 'Поле «details»: ожидается объект.' };
    }
    const details = isRecord(rawDetails) ? rawDetails : {};
    if (JSON.stringify(details).length > MAX_DETAILS_BYTES) {
      return { ok: false, message: 'Поле «details»: слишком большой объект.' };
    }

    const honeypot = readOptional(body['honeypot'], 'honeypot', 200);

    return {
      ok: true,
      payload: { source, requestId, subject, message, phone, email, telegram, pageUrl, details, honeypot },
    };
  } catch (error) {
    return { ok: false, message: error instanceof LeadFieldError ? error.message : 'Тело запроса не разобрано.' };
  }
}

function jsonResponse(body: unknown, status: number, headers: Readonly<Record<string, string>> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

interface ErrorExtras {
  /** Полевые ошибки платформы: имя поля → текст для показа рядом с полем. */
  readonly details?: Readonly<Record<string, string>>;
  readonly headers?: Readonly<Record<string, string>>;
}

function errorResponse(status: number, code: string, message: string, extras: ErrorExtras = {}): Response {
  const error: Record<string, unknown> = { code, message };
  if (extras.details !== undefined) error['details'] = extras.details;
  return jsonResponse({ error }, status, extras.headers);
}

const UNAVAILABLE_MESSAGE = 'Приём заявок временно недоступен. Позвоните в сервис или попробуйте позже.';
const VALIDATION_MESSAGE = 'Проверьте заполненные поля и отправьте заявку ещё раз.';

/** Полевые ошибки отказа платформы: `details` конверта — по первому тексту на поле. */
function platformFieldErrors(body: unknown): Record<string, string> {
  const messages: Record<string, string> = {};
  const error = isRecord(body) ? body['error'] : null;
  if (!isRecord(error)) return messages;

  const details = error['details'];
  if (!isRecord(details)) return messages;
  for (const [field, value] of Object.entries(details)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === 'string' && first !== '') messages[field] = first;
  }
  return messages;
}

/** Текст отказа платформы: поле из `details` или общее сообщение конверта. */
function platformMessage(body: unknown): string {
  const first = Object.values(platformFieldErrors(body))[0];
  if (first !== undefined) return first;
  const error = isRecord(body) ? body['error'] : null;
  if (!isRecord(error)) return VALIDATION_MESSAGE;
  const message = error['message'];
  return typeof message === 'string' && message !== '' ? message : VALIDATION_MESSAGE;
}

/** Идентификатор заявки из ответа платформы `{data: {id}}`. */
function platformLeadId(body: unknown): string | null {
  const data = isRecord(body) ? body['data'] : null;
  const id = isRecord(data) ? data['id'] : null;
  return typeof id === 'string' && id !== '' ? id : null;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/** Тело запроса к платформе: контракт формы переводится в поля публичного приёма заявок. */
function platformBody(payload: LeadPayload): string {
  return JSON.stringify({
    phone: payload.phone,
    email: payload.email,
    telegram: payload.telegram,
    subject: payload.subject,
    source: payload.source,
    message: payload.message,
    // Ловушка платформы: до платформы доходят только заявки с пустым полем.
    website: '',
    payload: {
      request_id: payload.requestId,
      page_url: payload.pageUrl,
      ...payload.details,
    },
  });
}

export const POST: APIRoute = async ({ request }) => {
  const env = getSiteEnv();
  if (env.w1doBaseUrl === null || env.w1doApiKey === null) {
    return errorResponse(503, 'leads_unavailable', UNAVAILABLE_MESSAGE);
  }

  const declaredLength = Number.parseInt(request.headers.get('content-length') ?? '', 10);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return errorResponse(413, 'payload_too_large', 'Заявка слишком большая.');
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return errorResponse(400, 'invalid_request', 'Тело запроса не прочитано.');
  }
  if (raw.length > MAX_BODY_BYTES) return errorResponse(413, 'payload_too_large', 'Заявка слишком большая.');

  let body: unknown;
  try {
    body = raw === '' ? null : (JSON.parse(raw) as unknown);
  } catch {
    return errorResponse(400, 'validation_failed', 'Тело запроса должно быть JSON.');
  }

  const parsed = parseLeadPayload(body);
  if (!parsed.ok) return errorResponse(400, 'validation_failed', parsed.message);

  if (parsed.payload.honeypot !== null) return jsonResponse({ ok: true, id: null }, 200);

  let upstream: Response;
  try {
    upstream = await fetch(`${env.w1doBaseUrl}${LEADS_PATH}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Api-Key': env.w1doApiKey,
      },
      body: platformBody(parsed.payload),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    console.warn('[site] /api/leads: платформа недоступна —', error instanceof Error ? error.name : 'unknown');
    return errorResponse(502, 'leads_upstream_error', UNAVAILABLE_MESSAGE);
  }

  const text = await upstream.text();
  const result: unknown = text === '' ? null : safeJson(text);

  if (upstream.status === 201) {
    return jsonResponse({ ok: true, id: platformLeadId(result) }, 201);
  }
  if (upstream.status === 422) {
    return errorResponse(422, 'validation_failed', platformMessage(result), { details: platformFieldErrors(result) });
  }
  if (upstream.status === 429) {
    const retryAfter = upstream.headers.get('retry-after');
    return errorResponse(429, 'too_many_leads', 'Слишком много заявок подряд. Подождите минуту и отправьте ещё раз.', {
      headers: retryAfter === null ? {} : { 'Retry-After': retryAfter },
    });
  }

  console.warn('[site] /api/leads: платформа ответила', upstream.status);
  return errorResponse(502, 'leads_upstream_error', UNAVAILABLE_MESSAGE);
};
