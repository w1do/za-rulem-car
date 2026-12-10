/** Контракт старого API заявок (`_astro/submitLead.*.js`): поля и ошибки. */

export type LeadSubmitErrorKind = 'validation' | 'rate_limited' | 'unavailable';

export const LEAD_ERROR_MESSAGES: Readonly<Record<LeadSubmitErrorKind, string>> = {
  validation: 'Проверьте заполненные поля и отправьте заявку ещё раз.',
  rate_limited: 'Слишком много заявок подряд. Подождите минуту и отправьте ещё раз.',
  unavailable: 'Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.',
};

export class LeadSubmitError extends Error {
  readonly kind: LeadSubmitErrorKind;
  /** Полевые отказы сервиса: имя поля → текст. Пусто — ошибка без разбивки по полям. */
  readonly details: Readonly<Record<string, string>>;

  constructor(kind: LeadSubmitErrorKind, details: Readonly<Record<string, string>> = {}) {
    super(LEAD_ERROR_MESSAGES[kind]);
    this.name = 'LeadSubmitError';
    this.kind = kind;
    this.details = details;
  }
}

export interface LeadRequest {
  readonly source: string;
  readonly requestId: string;
  readonly subject: string;
  readonly message: string;
  readonly phone: string | null;
  readonly email?: string | null;
  readonly telegram?: string | null;
  readonly details?: Readonly<Record<string, unknown>>;
  /** Заполненная ловушка для роботов — сервер гасит такую заявку без ошибки. */
  readonly honeypot?: string | null;
}

/** Идентификатор заявки: тот же формат, что на живом сайте (защита от повторной отправки). */
export function leadRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `lead-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function leadErrorMessage(error: unknown): string {
  return error instanceof LeadSubmitError ? LEAD_ERROR_MESSAGES[error.kind] : LEAD_ERROR_MESSAGES.unavailable;
}

/** Номер созданной заявки из ответа сайта `{ok: true, id}`; платформа его не вернула — `null`. */
function createdLeadId(body: unknown): string | null {
  if (!isRecord(body)) return null;
  const id = body['id'];
  return typeof id === 'string' && id !== '' ? id : null;
}

/**
 * Отправка заявки на серверный эндпоинт сайта, который передаёт её в приём заявок
 * w1do. Возвращает номер заявки, если сервис его отдал: форма показывает его
 * в подтверждении.
 */
export async function submitLead(request: LeadRequest, signal?: AbortSignal): Promise<string | null> {
  let response: Response;
  try {
    response = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: signal ?? null,
      body: JSON.stringify({
        source: request.source,
        requestId: request.requestId,
        subject: request.subject,
        message: request.message,
        phone: request.phone,
        email: request.email ?? null,
        telegram: request.telegram ?? null,
        pageUrl: typeof window === 'undefined' ? null : window.location.href,
        details: request.details ?? {},
        honeypot: request.honeypot ?? null,
      }),
    });
  } catch {
    throw new LeadSubmitError('unavailable');
  }

  if (response.ok) {
    try {
      return createdLeadId((await response.json()) as unknown);
    } catch {
      return null;
    }
  }
  if (response.status === 400 || response.status === 422) {
    throw new LeadSubmitError('validation', await leadFieldErrors(response));
  }
  if (response.status === 429) throw new LeadSubmitError('rate_limited');
  throw new LeadSubmitError('unavailable');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Полевые ошибки из конверта `{error: {details}}` сайта: строки и массивы строк. */
async function leadFieldErrors(response: Response): Promise<Readonly<Record<string, string>>> {
  let body: unknown;
  try {
    body = (await response.json()) as unknown;
  } catch {
    return {};
  }
  if (!isRecord(body)) return {};
  const error = body['error'];
  if (!isRecord(error)) return {};
  const details = error['details'];
  if (!isRecord(details)) return {};

  const messages: Record<string, string> = {};
  for (const [field, value] of Object.entries(details)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === 'string' && first !== '') messages[field] = first;
  }
  return messages;
}

/** Текст заявки из основного сообщения и дополнительных строк (как в старом бандле). */
export function leadMessage(message: string, extra: readonly (string | null)[]): string {
  const lines = extra.filter((line): line is string => typeof line === 'string' && line !== '');
  const text = message.trim();
  if (lines.length === 0) return text;
  return text === '' ? lines.join('\n') : [text, '', ...lines].join('\n');
}
