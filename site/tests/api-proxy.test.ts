import { describe, expect, it } from 'vitest';
import { isAllowedPlatformRequest, normalizePlatformPath } from '../src/lib/api/proxy';

describe('прокси /api/platform', () => {
  it('пропускает только методы и пути из белого списка', () => {
    expect(isAllowedPlatformRequest('GET', '/api/v1/public/meta')).toBe(true);
    expect(isAllowedPlatformRequest('POST', '/api/v1/public/requests')).toBe(true);
    expect(isAllowedPlatformRequest('GET', '/api/v1/public/executors/2')).toBe(true);
    expect(isAllowedPlatformRequest('POST', '/api/v1/auth/magic-link')).toBe(true);
    expect(isAllowedPlatformRequest('DELETE', '/api/v1/executor/responses/7')).toBe(true);
    expect(isAllowedPlatformRequest('POST', '/api/v1/billing/subscriptions/checkout')).toBe(true);
    expect(isAllowedPlatformRequest('GET', '/api/v1/admin/users')).toBe(false);
    expect(isAllowedPlatformRequest('POST', '/api/v1/public/meta')).toBe(false);
    expect(isAllowedPlatformRequest('GET', '/api/v1/billing/subscriptions/checkout')).toBe(false);
    expect(isAllowedPlatformRequest('GET', '/api/v1/public/executors/2/secret')).toBe(false);
  });

  it('не пропускает обход каталога и двойные слэши', () => {
    expect(normalizePlatformPath('/api/v1/public/meta')).toBe('/api/v1/public/meta');
    expect(normalizePlatformPath('/api/v1/../admin')).toBeNull();
    expect(normalizePlatformPath('/api//v1')).toBeNull();
    expect(normalizePlatformPath('api/v1')).toBeNull();
    expect(normalizePlatformPath('/api/v1\\admin')).toBeNull();
  });
});
