const currencyFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
});

/** Минорные единицы (копейки) → «1 500 ₽». `null`, если цены нет. */
export function formatMoneyMinor(amountMinor: number | null): string | null {
  if (amountMinor === null) return null;
  return currencyFormatter.format(amountMinor / 100);
}

export function formatRublesPrefix(amountMinor: number | null): string | null {
  const formatted = formatMoneyMinor(amountMinor);
  return formatted === null ? null : `от ${formatted}`;
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

/** ISO-дата CMS → «8 декабря 2026»; невалидная дата — `null`. */
export function formatDate(value: string | null): string | null {
  if (value === null) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return dateFormatter.format(date);
}
