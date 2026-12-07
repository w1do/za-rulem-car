export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_PATTERN = /^[+()\d\s-]{10,}$/;
export const URL_PATTERN = /^https?:\/\/\S+$/i;

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function isPhone(value: string): boolean {
  return PHONE_PATTERN.test(value.trim());
}

export function isHttpUrl(value: string): boolean {
  return URL_PATTERN.test(value.trim());
}
