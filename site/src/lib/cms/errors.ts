export interface CmsErrorOptions {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly traceId?: string | null;
  readonly cause?: unknown;
}

/** Ошибка публичного read-API CMS: конверт `{error:{code,message,details,trace_id}}`. */
export class CmsError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  readonly traceId: string | null;

  constructor(message: string, options: CmsErrorOptions) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'CmsError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details ?? null;
    this.traceId = options.traceId ?? null;
  }
}

/** Ответ 404 `not_found`: запись не найдена или не опубликована. */
export class CmsNotFoundError extends CmsError {
  constructor(message: string, options: Omit<CmsErrorOptions, 'status'>) {
    super(message, { ...options, status: 404 });
    this.name = 'CmsNotFoundError';
  }
}

/** Не заданы `CMS_BASE_URL` / `CMS_API_KEY` — CMS недоступна, но сайт обязан рендериться. */
export class CmsConfigError extends CmsError {
  constructor(message: string) {
    super(message, { status: 0, code: 'not_configured' });
    this.name = 'CmsConfigError';
  }
}

export function isCmsError(error: unknown): error is CmsError {
  return error instanceof CmsError;
}

export function isCmsNotFound(error: unknown): error is CmsNotFoundError {
  return error instanceof CmsNotFoundError;
}
