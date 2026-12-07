const moneyFormatter = new Intl.NumberFormat('ru-RU');

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const shortDateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const numberFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

export function formatMoney(minor: number | null | undefined): string {
  if (minor === null || minor === undefined || Number.isNaN(minor)) {
    return '—';
  }
  const normalized = Math.trunc(minor);
  const sign = normalized < 0 ? '−' : '';
  const absolute = Math.abs(normalized);
  const rubles = Math.floor(absolute / 100);
  const kopecks = absolute % 100;
  const rublesText = moneyFormatter.format(rubles);
  return kopecks === 0
    ? `${sign}${rublesText} ₽`
    : `${sign}${rublesText},${String(kopecks).padStart(2, '0')} ₽`;
}

export function parseMoneyToMinor(value: string): number | null {
  const normalized = value.replace(/\s|\u00a0/g, '').replace(',', '.');
  if (normalized === '' || !/^\d+(\.\d{0,2})?$/.test(normalized)) {
    return null;
  }
  const [rublesPart = '0', kopecksPart = ''] = normalized.split('.');
  const rubles = Number(rublesPart);
  const kopecks = Number(kopecksPart.padEnd(2, '0').slice(0, 2));
  if (!Number.isFinite(rubles) || !Number.isFinite(kopecks)) {
    return null;
  }
  return rubles * 100 + kopecks;
}

export function formatMoneyInput(minor: number | null | undefined): string {
  if (minor === null || minor === undefined || Number.isNaN(minor)) {
    return '';
  }
  const sign = minor < 0 ? '-' : '';
  const absolute = Math.abs(Math.trunc(minor));
  const rubles = Math.floor(absolute / 100);
  const kopecks = absolute % 100;
  return kopecks === 0
    ? `${sign}${rubles}`
    : `${sign}${rubles},${String(kopecks).padStart(2, '0')}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return dateFormatter.format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return dateTimeFormatter.format(date);
}

export function formatShortDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return shortDateTimeFormatter.format(date);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return numberFormatter.format(value);
}

export function formatDistance(km: number): string {
  return `${numberFormatter.format(km)} км`;
}

export function pluralizeRu(count: number, forms: [string, string, string]): string {
  const absolute = Math.abs(count) % 100;
  const lastDigit = absolute % 10;
  if (absolute > 10 && absolute < 20) {
    return forms[2];
  }
  if (lastDigit > 1 && lastDigit < 5) {
    return forms[1];
  }
  if (lastDigit === 1) {
    return forms[0];
  }
  return forms[2];
}

export function toIsoDate(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toIsoDate(date);
}

export function formatDateRange(from: string, to: string): string {
  return `${formatDate(from)} — ${formatDate(to)}`;
}
