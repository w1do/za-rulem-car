type MiddlewareHandler = (
  context: unknown,
  next: () => Promise<Response>,
) => Promise<Response> | Response;

/** Заглушка виртуального модуля `astro:middleware` для vitest. */
export function defineMiddleware<T extends MiddlewareHandler>(handler: T): T {
  return handler;
}
