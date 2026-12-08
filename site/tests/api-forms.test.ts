import { describe, expect, it } from 'vitest';
import { parsePriceMinor, safeNextPath } from '../src/lib/api/forms';

describe('поля SSR-форм', () => {
  it('принимает только внутренние адреса для redirect', () => {
    expect(safeNextPath('/account')).toBe('/account');
    expect(safeNextPath('/cabinet?tab=1')).toBe('/cabinet?tab=1');
    expect(safeNextPath('//evil.example')).toBeNull();
    expect(safeNextPath('https://evil.example')).toBeNull();
    expect(safeNextPath('/a\\b')).toBeNull();
    expect(safeNextPath(null)).toBeNull();
  });

  it('переводит цену из рублей в копейки', () => {
    expect(parsePriceMinor('4500')).toBe(450000);
    expect(parsePriceMinor('4 500,50')).toBe(450050);
    expect(parsePriceMinor('0')).toBe(0);
    expect(parsePriceMinor('-1')).toBeNull();
    expect(parsePriceMinor('цена')).toBeNull();
    expect(parsePriceMinor(null)).toBeNull();
  });
});
