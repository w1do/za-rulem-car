import { lazy, Suspense, useEffect, useState } from 'react';
import leafletStyles from 'leaflet/dist/leaflet.css?url';
import type { HomeMapMarker } from '@/lib/home-map';
import './HomeMap.css';

export interface Props {
  readonly points: readonly HomeMapMarker[];
}

// Leaflet обращается к `window` уже при импорте модуля, поэтому остров грузит
// его отдельным чанком в браузере: серверный рендер главной остаётся без карты,
// а место под неё занято плейсхолдером секции.
const HomeMapCanvas = lazy(() => import('./HomeMapCanvas'));

/**
 * Стили Leaflet (15 КБ) подключаются только перед показом карты: в шапке
 * документа они не нужны и удлиняют блокирующую отрисовку цепочку CSS.
 */
function loadLeafletStyles(): Promise<void> {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = leafletStyles;
    link.addEventListener('load', () => resolve(), { once: true });
    link.addEventListener('error', () => resolve(), { once: true });
    document.head.append(link);
  });
}

/**
 * Корень острова сервер отдаёт пустым: он же — точка наблюдения `client:visible`,
 * поэтому у него есть размер (абсолютный inset), пока карта не загружена.
 */
export default function HomeMap({ points }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    void loadLeafletStyles().then(() => setMounted(true));
  }, []);

  if (points.length === 0) return null;

  return (
    <div className="home-map">
      {mounted ? (
        <Suspense fallback={null}>
          <HomeMapCanvas points={points} />
        </Suspense>
      ) : null}
    </div>
  );
}
