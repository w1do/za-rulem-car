/**
 * Ошибки нашего FastAPI: конверт `{error:{code,message,details}}`.
 * `details` у 422 — список `{field,message}`, из него собираются ошибки полей формы.
 */

export interface ApiErrorOptions {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly retryAfterSeconds?: number | null;
  readonly cause?: unknown;
}

export interface ApiFieldError {
  readonly field: string;
  readonly message: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Ошибки полей из `details` FastAPI; пустой объект, если разобрать нечего. */
export function fieldErrorsFrom(details: unknown): Readonly<Record<string, string>> {
  if (!Array.isArray(details)) return {};
  const errors: Record<string, string> = {};
  for (const item of details) {
    if (!isRecord(item)) continue;
    const field = item['field'];
    const message = item['message'];
    if (typeof field !== 'string' || typeof message !== 'string' || field === '') continue;
    if (errors[field] === undefined) errors[field] = humanizeFieldMessage(message);
  }
  return errors;
}

/** Сообщения Pydantic («Field required», «String should have at least 5 characters») — по-русски. */
function humanizeFieldMessage(message: string): string {
  if (message === 'Field required') return 'Это поле обязательно';
  if (message.startsWith('String should have at least ')) return 'Слишком короткое значение';
  if (message.startsWith('String should have at most ')) return 'Слишком длинное значение';
  if (message.startsWith('Input should be a valid email')) return 'Некорректный адрес почты';
  return message;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  readonly retryAfterSeconds: number | null;

  constructor(message: string, options: ApiErrorOptions) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details ?? null;
    this.retryAfterSeconds = options.retryAfterSeconds ?? null;
  }

  /** Ошибки по полям формы (422). */
  get fieldErrors(): Readonly<Record<string, string>> {
    return fieldErrorsFrom(this.details);
  }

  /** Сеть, таймаут, разбор ответа: повтор имеет смысл. */
  get isTransport(): boolean {
    return this.status === 0;
  }
}

/** 404 `not_found`: запись не найдена (или не опубликована). */
export class ApiNotFoundError extends ApiError {
  constructor(message: string, options: Omit<ApiErrorOptions, 'status'>) {
    super(message, { ...options, status: 404 });
    this.name = 'ApiNotFoundError';
  }
}

/** `API_BASE_URL` не задана — страница обязана показать экран, а не упасть. */
export class ApiConfigError extends ApiError {
  constructor(message: string) {
    super(message, { status: 0, code: 'not_configured' });
    this.name = 'ApiConfigError';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isApiNotFound(error: unknown): error is ApiNotFoundError {
  return error instanceof ApiNotFoundError;
}
