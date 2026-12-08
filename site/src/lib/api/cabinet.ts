import type { ExecutorProfile, ExecutorSubscription } from './types';

/** Профиль есть и верификация одобрена — лента заявок откроется (если есть подписка). */
export function isVerified(profile: ExecutorProfile | null): boolean {
  return profile !== null && profile.verification_status === 'approved';
}

export function hasActiveSubscription(subscription: ExecutorSubscription | null): boolean {
  return subscription !== null && subscription.status === 'active';
}

/**
 * Что показать вместо ленты заявок: профиль → верификация → подписка.
 * Так 403 и 402 разводятся по смыслу, а не сливаются в «нет доступа».
 */
export type CabinetGate = 'no_profile' | 'verification' | 'subscription' | 'ready';

export function cabinetGate(
  profile: ExecutorProfile | null,
  subscription: ExecutorSubscription | null,
): CabinetGate {
  if (profile === null) return 'no_profile';
  if (profile.verification_status !== 'approved') return 'verification';
  if (!hasActiveSubscription(subscription)) return 'subscription';
  return 'ready';
}
