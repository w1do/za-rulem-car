import { describe, expect, it } from 'vitest';
import {
  PHONE_MASK,
  formatPhone,
  isPhoneComplete,
  normalizePhone,
  phoneDigits,
  telHref,
} from '../src/lib/phone-mask';

/**
 * Маска телефона: человек вводит цифры, скобки и дефисы появляются сами,
 * а на сервер уходит нормализованный номер `+7XXXXXXXXXX`.
 */

describe('маска телефона', () => {
  it('подсказка поля показывает полный номер', () => {
    expect(PHONE_MASK).toBe('+7 (999) 000-00-00');
  });

  it('собирает номер по шагам ввода', () => {
    expect(formatPhone('')).toBe('');
    expect(formatPhone('9')).toBe('+7 (9');
    expect(formatPhone('978')).toBe('+7 (978');
    expect(formatPhone('9781')).toBe('+7 (978) 1');
    expect(formatPhone('978123')).toBe('+7 (978) 123');
    expect(formatPhone('97812345')).toBe('+7 (978) 123-45');
    expect(formatPhone('9781234567')).toBe('+7 (978) 123-45-67');
    expect(formatPhone('9781234567')).toBe('+7 (978) 123-45-67');
  });

  it('понимает вставку с 8, +7 и без кода страны', () => {
    expect(formatPhone('8 (978) 123-45-67')).toBe('+7 (978) 123-45-67');
    expect(formatPhone('+7 978 123 45 67')).toBe('+7 (978) 123-45-67');
    expect(formatPhone('79781234567')).toBe('+7 (978) 123-45-67');
  });

  it('отбрасывает лишние цифры и мусор', () => {
    expect(formatPhone('+7 (978) 123-45-67 доб. 12')).toBe('+7 (978) 123-45-67');
    expect(formatPhone('буквы')).toBe('');
    expect(phoneDigits('8-978-123-45-67')).toBe('79781234567');
  });

  it('отдаёт на сервер только полный номер', () => {
    expect(normalizePhone('+7 (978) 123-45-67')).toBe('+79781234567');
    expect(normalizePhone('8 978 123-45-67')).toBe('+79781234567');
    expect(normalizePhone('+7 (978) 123-45')).toBeNull();
    expect(normalizePhone('')).toBeNull();
  });

  it('полнота номера и ссылка tel:', () => {
    expect(isPhoneComplete('+7 (978) 123-45-67')).toBe(true);
    expect(isPhoneComplete('+7 (978) 123')).toBe(false);
    expect(telHref('+7 (978) 123-45-67')).toBe('tel:+79781234567');
  });
});
