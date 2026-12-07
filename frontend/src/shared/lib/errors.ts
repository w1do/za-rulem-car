interface ErrorLike {
  message?: unknown;
  status?: unknown;
  code?: unknown;
}

function asErrorLike(error: unknown): ErrorLike | null {
  if (typeof error === 'object' && error !== null) {
    return error;
  }
  return null;
}

export function getErrorMessage(
  error: unknown,
  fallback = 'Что-то пошло не так. Попробуйте ещё раз.',
): string {
  const candidate = asErrorLike(error);
  if (candidate && typeof candidate.message === 'string' && candidate.message.trim() !== '') {
    return candidate.message;
  }
  return fallback;
}

export function getErrorStatus(error: unknown): number | null {
  const candidate = asErrorLike(error);
  if (candidate && typeof candidate.status === 'number') {
    return candidate.status;
  }
  return null;
}
