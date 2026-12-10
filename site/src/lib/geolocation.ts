import type { GeoPoint } from './nearby';

/**
 * Геолокация браузера: одна обёртка на кнопку карты и на кнопку в форме заявки,
 * чтобы сообщения об отказе были одинаковыми.
 */

const GEO_OPTIONS = {
  enableHighAccuracy: false,
  timeout: 8000,
  maximumAge: 60_000,
} as const;

/** Причина отказа браузера (код `PositionError`) → понятное человеку действие. */
export function geoErrorMessage(code: number): string {
  if (code === 1) return 'Доступ к геолокации запрещён — разрешите его в настройках браузера.';
  if (code === 2) return 'Не удалось определить местоположение — укажите точку на карте.';
  if (code === 3) return 'Браузер не ответил вовремя — попробуйте ещё раз.';
  return 'Не удалось определить местоположение — укажите точку на карте.';
}

/** Текущая точка или отказ с текстом из `geoErrorMessage`. */
export function locateUser(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || navigator.geolocation === undefined) {
      reject(new Error('Браузер не поддерживает геолокацию — укажите точку на карте.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      (error) => reject(new Error(geoErrorMessage(error.code))),
      GEO_OPTIONS,
    );
  });
}
