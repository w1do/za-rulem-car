import type { APIRoute } from 'astro';
import { getSiteEnv } from '@/lib/env';

/**
 * Приём заявок нового сайта: тело проверяется по контракту старого API
 * (`_astro/submitLead.*.js`) и уходит на `${LEGACY_API_ORIGIN}/api/leads`.
 * Персональные данные и ключи не логируются: в консоль попадает только статус.
 */

const MAX_BODY_BYTES = 16 * 1024;
const MAX_DETAILS_BYTES = 8 * 1024;
const UPSTREAM_TIMEOUT_MS = 8000;

const SOURCE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface LeadPayload {
  readonly source: string;
  readonly requestId: string;
  readonly subject: string;
  readonly message: string;
  readonly phone: string;
  readonly email: string | null;
  readonly pageUrl: string | null;
  readonly details: Record<string, unknown>;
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

    return { ok: true, payload: { source, requestId, subject, message, phone, email, pageUrl, details } };
  } catch (error) {
    return { ok: false, message: error instanceof LeadFieldError ? error.message : 'Тело запроса не разобрано.' };
  }
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function errorResponse(status: number, code: string, message: string): Response {
  return jsonResponse({ error: { code, message } }, status);
}

const UNAVAILABLE_MESSAGE = 'Приём заявок временно недоступен. Позвоните в сервис или попробуйте позже.';

export const POST: APIRoute = async ({ request }) => {
  const env = getSiteEnv();
  if (env.legacyApiOrigin === null) return errorResponse(503, 'leads_unavailable', UNAVAILABLE_MESSAGE);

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

  let upstream: Response;
  try {
    upstream = await fetch(`${env.legacyApiOrigin}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(parsed.payload),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    console.warn('[site] /api/leads: старое API недоступно —', error instanceof Error ? error.name : 'unknown');
    return errorResponse(502, 'leads_upstream_error', UNAVAILABLE_MESSAGE);
  }

  const text = await upstream.text();
  if (upstream.ok) {
    return new Response(text === '' ? JSON.stringify({ ok: true }) : text, {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
  if (upstream.status === 422 || upstream.status === 429) {
    return new Response(text === '' ? JSON.stringify({ ok: false }) : text, {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  console.warn('[site] /api/leads: старое API ответило', upstream.status);
  return errorResponse(502, 'leads_upstream_error', UNAVAILABLE_MESSAGE);
};
