/** Контракт старого API заявок (`_astro/submitLead.*.js`): поля и ошибки. */

export type LeadSubmitErrorKind = 'validation' | 'rate_limited' | 'unavailable';

export const LEAD_ERROR_MESSAGES: Readonly<Record<LeadSubmitErrorKind, string>> = {
  validation: 'Проверьте заполненные поля и отправьте заявку ещё раз.',
  rate_limited: 'Слишком много заявок подряд. Подождите минуту и отправьте ещё раз.',
  unavailable: 'Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.',
};

export class LeadSubmitError extends Error {
  readonly kind: LeadSubmitErrorKind;

  constructor(kind: LeadSubmitErrorKind) {
    super(LEAD_ERROR_MESSAGES[kind]);
    this.name = 'LeadSubmitError';
    this.kind = kind;
  }
}

export interface LeadRequest {
  readonly source: string;
  readonly requestId: string;
  readonly subject: string;
  readonly message: string;
  readonly phone: string | null;
  readonly email?: string | null;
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

/** Отправка заявки на серверный эндпоинт сайта, который проксирует её в старое API. */
export async function submitLead(request: LeadRequest, signal?: AbortSignal): Promise<void> {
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
        pageUrl: typeof window === 'undefined' ? null : window.location.href,
        details: request.details ?? {},
        honeypot: request.honeypot ?? null,
      }),
    });
  } catch {
    throw new LeadSubmitError('unavailable');
  }

  if (response.ok) return;
  if (response.status === 400 || response.status === 422) throw new LeadSubmitError('validation');
  if (response.status === 429) throw new LeadSubmitError('rate_limited');
  throw new LeadSubmitError('unavailable');
}

/** Текст заявки из основного сообщения и дополнительных строк (как в старом бандле). */
export function leadMessage(message: string, extra: readonly (string | null)[]): string {
  const lines = extra.filter((line): line is string => typeof line === 'string' && line !== '');
  const text = message.trim();
  if (lines.length === 0) return text;
  return text === '' ? lines.join('\n') : [text, '', ...lines].join('\n');
}
