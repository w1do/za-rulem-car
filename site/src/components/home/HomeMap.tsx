import { lazy, Suspense, useEffect, useState } from 'react';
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
 * Корень острова сервер отдаёт пустым: он же — точка наблюдения `client:visible`,
 * поэтому у него есть размер (абсолютный inset), пока карта не загружена.
 */
export default function HomeMap({ points }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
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
