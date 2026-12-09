import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import type { HomeMapMarker } from '@/lib/home-map';

export interface Props {
  readonly points: readonly HomeMapMarker[];
}

// CARTO Positron без ключа отдаёт плитки-водяные знаки («API KEY REQUIRED»),
// поэтому подложка — OpenStreetMap: светлый монохром задаёт фильтр в CSS.
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const TILE_SUBDOMAINS = ['a', 'b', 'c'];
const BOUNDS_OPTIONS = { padding: [32, 32] as [number, number], maxZoom: 7 };

/** Текст из CMS попадает в `divIcon` строкой — экранируем, а не доверяем разметке. */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/gu, (char) => `&#${char.charCodeAt(0)};`);
}

/**
 * Метка — настоящая ссылка: она фокусируется с клавиатуры, срабатывает
 * по Enter и ведёт на страницу города без обработчиков Leaflet. Подпись
 * с названием показывается таблеткой при наведении и фокусе.
 */
function markerIcon(point: HomeMapMarker): L.DivIcon {
  const name = escapeHtml(point.name);
  return L.divIcon({
    className: 'home-map-marker',
    html:
      `<a class="home-map__pin" href="${escapeHtml(point.href)}" aria-label="${name}" title="${name}">` +
      '<span class="home-map__pin-dot" aria-hidden="true"></span>' +
      `<span class="home-map__pin-label" aria-hidden="true">${name}</span>` +
      '</a>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Подложка — декор и не читается скринридером; сама карта — именованный регион. */
function MapA11y(): null {
  const map = useMap();

  useEffect(() => {
    const panes = map.getPanes();
    panes.tilePane.setAttribute('aria-hidden', 'true');
    panes.shadowPane.setAttribute('aria-hidden', 'true');
    const container = map.getContainer();
    container.setAttribute('role', 'region');
    container.setAttribute('aria-label', 'Карта городов');
  }, [map]);

  return null;
}

export default function HomeMapCanvas({ points }: Props) {
  const icons = useMemo(() => points.map(markerIcon), [points]);
  const bounds = useMemo(() => {
    const box = L.latLngBounds([]);
    for (const point of points) box.extend([point.latitude, point.longitude]);
    return box;
  }, [points]);
  const motion = useMemo(prefersReducedMotion, []);

  return (
    <MapContainer
      bounds={bounds}
      boundsOptions={BOUNDS_OPTIONS}
      minZoom={3}
      maxZoom={12}
      scrollWheelZoom={false}
      zoomControl={false}
      zoomAnimation={!motion}
      fadeAnimation={!motion}
      markerZoomAnimation={!motion}
    >
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} subdomains={TILE_SUBDOMAINS} maxZoom={20} />
      <MapA11y />
      {points.map((point, index) => (
        <Marker
          key={point.href}
          position={[point.latitude, point.longitude]}
          icon={icons[index]}
          keyboard={false}
          riseOnHover
        />
      ))}
    </MapContainer>
  );
}
