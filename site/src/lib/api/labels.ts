import type {
  RequestStatus,
  ResponseStatus,
  ServiceType,
  UrgencyLevel,
  VerificationStatus,
} from './types';

export const SERVICE_LABELS: Readonly<Record<ServiceType, string>> = {
  fuel_delivery: 'Доставка топлива',
  tech_help: 'Техпомощь на дороге',
};

export const URGENCY_LABELS: Readonly<Record<UrgencyLevel, string>> = {
  standard: 'Обычная',
  urgent: 'Срочная',
  critical: 'Критическая',
};

export const REQUEST_STATUS_LABELS: Readonly<Record<RequestStatus, string>> = {
  pending_payment: 'Ждёт оплаты',
  new: 'Новая',
  has_responses: 'Есть отклики',
  accepted: 'Исполнитель выбран',
  completed: 'Выполнена',
  canceled: 'Отменена',
  rejected: 'Отклонена',
  expired: 'Истекла',
};

export const RESPONSE_STATUS_LABELS: Readonly<Record<ResponseStatus, string>> = {
  pending: 'Ожидает ответа',
  accepted: 'Принят',
  rejected: 'Отклонён',
  withdrawn: 'Отозван',
};

export const VERIFICATION_LABELS: Readonly<Record<VerificationStatus, string>> = {
  none: 'Не отправлена',
  pending: 'На проверке',
  approved: 'Подтверждена',
  rejected: 'Отклонена',
};

export type StatusTone = 'neutral' | 'accent' | 'muted';

export function requestStatusTone(status: RequestStatus): StatusTone {
  if (status === 'accepted' || status === 'has_responses') return 'accent';
  if (status === 'completed') return 'neutral';
  return 'muted';
}

export function responseStatusTone(status: ResponseStatus): StatusTone {
  if (status === 'accepted') return 'accent';
  if (status === 'pending') return 'neutral';
  return 'muted';
}

export function serviceLabel(value: ServiceType): string {
  return SERVICE_LABELS[value] ?? value;
}

export function urgencyLabel(value: UrgencyLevel): string {
  return URGENCY_LABELS[value] ?? value;
}

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

/** Копейки → «1 500 ₽»: API отдаёт суммы в минорных единицах. */
export function formatMoneyMinor(minor: number | null | undefined): string {
  if (minor === null || minor === undefined || !Number.isFinite(minor)) return '—';
  return money.format(minor / 100);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (iso === null || iso === undefined) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

export function formatDistance(km: number | null | undefined): string | null {
  if (km === null || km === undefined || !Number.isFinite(km)) return null;
  return km < 1 ? 'меньше 1 км' : `${km.toFixed(1).replace('.', ',')} км`;
}

export function formatRating(rating: number | null): string {
  if (rating === null) return 'без оценок';
  return rating.toFixed(1).replace('.', ',');
}
