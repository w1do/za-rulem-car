import L from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { HomeMapMarker } from '@/lib/home-map';
import { formatCoords } from '@/lib/nearby';
import type { GeoPoint } from '@/lib/nearby';
import './HomeMap.css';

export interface Props {
  readonly cities: readonly HomeMapMarker[];
  /** Выбранная точка: её ставит клик по карте, метка города и геолокация. */
  readonly point: GeoPoint | null;
  /** Адрес точки из обратного геокодирования; `null` — показываем координаты. */
  readonly pointAddress: string | null;
  /** Центр текущего города пользователя: с него начинается обзор. */
  readonly initialCity: GeoPoint | null;
  readonly onPickPoint: (point: GeoPoint) => void;
  readonly onPickCity: (city: HomeMapMarker) => void;
  /** Кнопка «Моё местоположение»: общая логика в острове, карте остаётся вид. */
  readonly onLocate: () => Promise<GeoPoint | null>;
  readonly onOpenLead: () => void;
}

// CARTO Positron без ключа отдаёт плитки-водяные знаки («API KEY REQUIRED»),
// поэтому подложка — OpenStreetMap: светлый монохром задаёт фильтр в CSS.
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const TILE_SUBDOMAINS = ['a', 'b', 'c'];
const BOUNDS_OPTIONS = { padding: [32, 32] as [number, number], maxZoom: 7 };
const CITY_ZOOM = 9;
const POINT_ZOOM = 12;
/** Подсказка про Ctrl живёт недолго: это отклик на попытку прокрутки, не плашка. */
const WHEEL_HINT_MS = 2600;

/** Текст из CMS попадает в `divIcon` строкой — экранируем, а не доверяем разметке. */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/gu, (char) => `&#${char.charCodeAt(0)};`);
}

/**
 * Метка города — круглая точка с подписью. Клик по ней выбирает центр города
 * и открывает попап: раньше метка была ссылкой, но теперь карта работает как
 * карта, а ссылка на город живёт в попапе и в списке под секцией.
 */
function cityIcon(point: HomeMapMarker): L.DivIcon {
  const name = escapeHtml(point.name);
  return L.divIcon({
    className: 'home-map-marker',
    html:
      '<span class="home-map__pin">' +
      '<span class="home-map__pin-dot" aria-hidden="true"></span>' +
      `<span class="home-map__pin-label" aria-hidden="true">${name}</span>` +
      '</span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

/** Точка человека: ядро с кольцом-пульсом; пульс гаснет при reduced motion. */
const POINT_ICON = L.divIcon({
  className: 'home-map-point',
  html:
    '<span class="home-map-point__ring" aria-hidden="true"></span>' +
    '<span class="home-map-point__dot" aria-hidden="true"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Публичный адрес точки для чтения карты: адрес из геокодера, иначе координаты. */
function pointLabel(point: GeoPoint, address: string | null): string {
  return address !== null && address !== '' ? address : formatCoords(point);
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
    container.setAttribute('tabindex', '0');
  }, [map]);

  return null;
}

interface ControllerProps {
  readonly bounds: L.LatLngBounds;
  readonly onPickPoint: (point: GeoPoint) => void;
  readonly onLocate: () => Promise<GeoPoint | null>;
}

/**
 * Поведение карты и её собственные кнопки: зум, «Моё местоположение» и
 * «Все города». Колесо не перехватывает страницу до клика или фокуса, а с
 * Ctrl/⌘ работает всегда — иначе человек неожиданно остаётся без прокрутки.
 */
function MapController({ bounds, onPickPoint, onLocate }: ControllerProps) {
  const map = useMap();
  const [hint, setHint] = useState(false);
  const hintTimer = useRef<number | null>(null);

  useMapEvents({
    click: (event) => {
      // Кнопки карты живут в её контейнере: их клик не должен ставить точку.
      const target = event.originalEvent.target;
      if (target instanceof Element && target.closest('.home-map__controls') !== null) return;
      onPickPoint({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });

  useEffect(() => {
    const container = map.getContainer();
    const enableWheel = (): void => {
      map.scrollWheelZoom.enable();
    };
    const disableWheel = (): void => {
      map.scrollWheelZoom.disable();
    };

    const onFocusOut = (event: FocusEvent): void => {
      const next = event.relatedTarget;
      if (next instanceof Node && container.contains(next)) return;
      disableWheel();
    };

    const onWheel = (event: WheelEvent): void => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        const step = event.deltaY < 0 ? 1 : -1;
        map.setZoom(map.getZoom() + step, { animate: !prefersReducedMotion() });
        return;
      }
      if (map.scrollWheelZoom.enabled()) return;
      if (hintTimer.current !== null) window.clearTimeout(hintTimer.current);
      setHint(true);
      hintTimer.current = window.setTimeout(() => setHint(false), WHEEL_HINT_MS);
    };

    container.addEventListener('focusin', enableWheel);
    container.addEventListener('pointerdown', enableWheel);
    container.addEventListener('focusout', onFocusOut);
    container.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      container.removeEventListener('focusin', enableWheel);
      container.removeEventListener('pointerdown', enableWheel);
      container.removeEventListener('focusout', onFocusOut);
      container.removeEventListener('wheel', onWheel);
      if (hintTimer.current !== null) window.clearTimeout(hintTimer.current);
      disableWheel();
    };
  }, [map]);

  const locate = (): void => {
    void onLocate().then((point) => {
      if (point === null) return;
      map.setView([point.latitude, point.longitude], POINT_ZOOM, { animate: !prefersReducedMotion() });
    });
  };

  const fitAll = (): void => {
    map.closePopup();
    map.fitBounds(bounds, { ...BOUNDS_OPTIONS, animate: !prefersReducedMotion() });
  };

  return (
    <>
      <div className="home-map__controls">
        <div className="home-map__zoom">
          <button
            type="button"
            className="home-map__control"
            aria-label="Приблизить карту"
            onClick={() => map.zoomIn()}
          >
            <span aria-hidden="true">+</span>
          </button>
          <button
            type="button"
            className="home-map__control"
            aria-label="Отдалить карту"
            onClick={() => map.zoomOut()}
          >
            <span aria-hidden="true">−</span>
          </button>
        </div>
        <button
          type="button"
          className="home-map__control home-map__control--locate"
          aria-label="Моё местоположение"
          title="Моё местоположение"
          onClick={locate}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" focusable="false">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          className="home-map__control home-map__control--all"
          aria-label="Показать все города"
          onClick={fitAll}
        >
          Все города
        </button>
      </div>
      {hint ? (
        <p className="home-map__hint" role="status">
          Чтобы приблизить, зажмите Ctrl
        </p>
      ) : null}
    </>
  );
}

export default function HomeMapCanvas({
  cities,
  point,
  pointAddress,
  initialCity,
  onPickPoint,
  onPickCity,
  onLocate,
  onOpenLead,
}: Props) {
  const icons = useMemo(() => cities.map(cityIcon), [cities]);
  const bounds = useMemo(() => {
    const box = L.latLngBounds([]);
    for (const city of cities) box.extend([city.latitude, city.longitude]);
    return box;
  }, [cities]);
  const motion = useMemo(prefersReducedMotion, []);
  // Тач: перетаскивание двумя пальцами и пинч, а один палец прокручивает страницу.
  const coarsePointer = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
    [],
  );
  const view =
    initialCity === null
      ? { bounds, boundsOptions: BOUNDS_OPTIONS }
      : { center: [initialCity.latitude, initialCity.longitude] as [number, number], zoom: CITY_ZOOM };

  return (
    <MapContainer
      {...view}
      minZoom={3}
      maxZoom={12}
      scrollWheelZoom={false}
      zoomControl={false}
      dragging={!coarsePointer}
      touchZoom
      zoomAnimation={!motion}
      fadeAnimation={!motion}
      markerZoomAnimation={!motion}
      className="home-map__leaflet"
    >
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} subdomains={TILE_SUBDOMAINS} maxZoom={20} />
      <MapA11y />
      <MapController bounds={bounds} onPickPoint={onPickPoint} onLocate={onLocate} />

      {cities.map((city, index) => (
        <Marker
          key={city.href}
          position={[city.latitude, city.longitude]}
          icon={icons[index]}
          alt={city.name}
          title={city.name}
          riseOnHover
          eventHandlers={{ click: () => onPickCity(city) }}
        >
          <Popup>
            <div className="home-map-popup">
              <p className="home-map-popup__title">{city.name}</p>
              <a className="home-map-popup__link" href={city.href}>
                Услуги города →
              </a>
              <button type="button" className="home-map-popup__action" onClick={onOpenLead}>
                Оставить заявку
              </button>
            </div>
          </Popup>
        </Marker>
      ))}

      {point !== null ? (
        <Marker
          position={[point.latitude, point.longitude]}
          icon={POINT_ICON}
          alt="Ваша точка"
          draggable
          autoPan
          zIndexOffset={1000}
          eventHandlers={{
            dragend: (event) => {
              const target = event.target as L.Marker;
              const latlng = target.getLatLng();
              onPickPoint({ latitude: latlng.lat, longitude: latlng.lng });
            },
          }}
        >
          <Popup>
            <div className="home-map-popup">
              <p className="home-map-popup__title">Ваша точка</p>
              <p className="home-map-popup__text">{pointLabel(point, pointAddress)}</p>
              <button type="button" className="home-map-popup__action" onClick={onOpenLead}>
                Оставить заявку здесь
              </button>
            </div>
          </Popup>
        </Marker>
      ) : null}
    </MapContainer>
  );
}
