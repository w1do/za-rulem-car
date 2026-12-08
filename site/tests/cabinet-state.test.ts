import { describe, expect, it } from 'vitest';
import { accountHref, canCancelRequest, canAcceptResponse } from '../src/lib/api/account';
import { cabinetGate, hasActiveSubscription } from '../src/lib/api/cabinet';
import type { ExecutorProfile, ExecutorSubscription } from '../src/lib/api/types';
import { PROFILE_FIXTURE } from './helpers/api-page';

const profile = (status: ExecutorProfile['verification_status']): ExecutorProfile => ({
  ...PROFILE_FIXTURE,
  service_types: [...PROFILE_FIXTURE.service_types],
  verification_status: status,
});

const subscription = (status: ExecutorSubscription['status']): ExecutorSubscription => ({
  plan_code: 'month',
  status,
  expires_at: '2027-01-01T00:00:00Z',
});

describe('состояния кабинетов', () => {
  it('разводит профиль, верификацию, подписку и готовую ленту', () => {
    expect(cabinetGate(null, null)).toBe('no_profile');
    expect(cabinetGate(profile('pending'), subscription('active'))).toBe('verification');
    expect(cabinetGate(profile('approved'), subscription('expired'))).toBe('subscription');
    expect(cabinetGate(profile('approved'), subscription('active'))).toBe('ready');
    expect(hasActiveSubscription(null)).toBe(false);
  });

  it('ссылка входа ведёт в кабинет при сессии и на форму входа без неё', () => {
    expect(accountHref(true)).toBe('/account');
    expect(accountHref(false)).toBe('/login');
  });

  it('отменять можно только живую заявку, принимать — только висящий отклик', () => {
    expect(canCancelRequest('new')).toBe(true);
    expect(canCancelRequest('has_responses')).toBe(true);
    expect(canCancelRequest('accepted')).toBe(false);
    expect(canCancelRequest('canceled')).toBe(false);
    expect(canAcceptResponse('pending', 'has_responses')).toBe(true);
    expect(canAcceptResponse('accepted', 'new')).toBe(false);
    expect(canAcceptResponse('pending', 'completed')).toBe(false);
  });
});
