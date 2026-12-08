/** Белый список путей прокси `/api/platform` — браузерные острова ходят только сюда. */

const ID = String.raw`\d+`;

export interface PlatformRoute {
  readonly method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  readonly pattern: RegExp;
}

const ROUTES: readonly PlatformRoute[] = [
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/public/meta$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/public/executors$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/public/executors/${ID}$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/public/requests$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/public/requests/${ID}$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/public/requests$`) },

  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/auth/magic-link$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/auth/consume$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/auth/logout$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/auth/me$`) },

  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/me/requests$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/me/requests/${ID}$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/me/requests/${ID}/cancel$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/me/requests/${ID}/responses$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/me/responses$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/me/responses/${ID}/accept$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/me/requests/${ID}/disputes$`) },

  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/executor/profile$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/executor/profile$`) },
  { method: 'PATCH', pattern: new RegExp(String.raw`^/api/v1/executor/profile$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/executor/verification$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/executor/subscription$`) },
  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/executor/requests$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/executor/requests/${ID}/responses$`) },
  { method: 'DELETE', pattern: new RegExp(String.raw`^/api/v1/executor/responses/${ID}$`) },

  { method: 'GET', pattern: new RegExp(String.raw`^/api/v1/billing/plans$`) },
  { method: 'POST', pattern: new RegExp(String.raw`^/api/v1/billing/subscriptions/checkout$`) },
];

/** Путь после `/api/platform`; `null` — недопустимая форма (обход каталога и т. п.). */
export function normalizePlatformPath(rawPath: string): string | null {
  if (!rawPath.startsWith('/')) return null;
  if (rawPath.includes('..') || rawPath.includes('//') || rawPath.includes('\\')) return null;
  if (rawPath.length > 512) return null;
  return rawPath;
}

export function isAllowedPlatformRequest(method: string, path: string): boolean {
  const upper = method.toUpperCase();
  return ROUTES.some((route) => route.method === upper && route.pattern.test(path));
}
