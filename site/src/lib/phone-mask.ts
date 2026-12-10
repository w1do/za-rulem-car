/**
 * Маска телефона для формы заявки: страна одна, поэтому номер всегда
 * приводится к `+7XXXXXXXXXX`. Отдельной библиотеки нет — правил немного,
 * а маска должна работать без зависимостей и в тестах, и в браузере.
 */

/** Подпись поля-примера: она же план ввода. */
export const PHONE_MASK = '+7 (999) 000-00-00';

const COUNTRY_CODE = '7';
const NATIONAL_LENGTH = 10;

function digitsOf(value: string): string {
  return value.replace(/\D+/gu, '');
}

/**
 * Цифры номера, приведённые к 11 знакам с ведущей семёркой. «8 978…» —
 * привычная запись с восьмёркой, «978…» — вставка без кода страны; обе дают
 * один и тот же номер. Лишние цифры отбрасываются.
 */
export function phoneDigits(value: string): string {
  const raw = digitsOf(value);
  if (raw === '') return '';
  if (raw.startsWith('8')) return `${COUNTRY_CODE}${raw.slice(1)}`.slice(0, 11);
  if (raw.startsWith(COUNTRY_CODE)) return raw.slice(0, 11);
  return `${COUNTRY_CODE}${raw}`.slice(0, 11);
}

/** Значение поля на вводе: собирается по маске, скобки и дефисы появляются сами. */
export function formatPhone(value: string): string {
  const national = phoneDigits(value).slice(1);
  if (national === '') return '';
  if (national.length <= 3) return `+7 (${national}`;
  if (national.length <= 6) return `+7 (${national.slice(0, 3)}) ${national.slice(3)}`;
  if (national.length <= 8) {
    return `+7 (${national.slice(0, 3)}) ${national.slice(3, 6)}-${national.slice(6)}`;
  }
  return `+7 (${national.slice(0, 3)}) ${national.slice(3, 6)}-${national.slice(6, 8)}-${national.slice(8)}`;
}

/** Номер для сервера: только полный, иначе `null` — маска не заменяет проверку. */
export function normalizePhone(value: string): string | null {
  const all = phoneDigits(value);
  if (all.length !== COUNTRY_CODE.length + NATIONAL_LENGTH) return null;
  return `+${all}`;
}

/** Маска заполнена до конца — можно отправлять. */
export function isPhoneComplete(value: string): boolean {
  return normalizePhone(value) !== null;
}

/** Номер для ссылки `tel:`: без пробелов, скобок и дефисов. */
export function telHref(value: string): string {
  return `tel:+${phoneDigits(value)}`;
}
