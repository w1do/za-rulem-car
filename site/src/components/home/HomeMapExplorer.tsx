import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import leafletStyles from 'leaflet/dist/leaflet.css?url';
import { locateUser } from '@/lib/geolocation';
import type { HomeMapMarker } from '@/lib/home-map';
import {
  NEARBY_PAGE_SIZE,
  NEARBY_SERVICE_TAGS,
  distanceLabel,
  formatCoords,
  nearbyList,
} from '@/lib/nearby';
import type { GeoPoint, NearbyPartner, RankedPartner } from '@/lib/nearby';
import { telHref } from '@/lib/phone-mask';
import MapLeadDialog from './MapLeadDialog';
import './HomeMapExplorer.css';

export interface InitialCity extends GeoPoint {
  readonly name: string;
}

export interface Props {
  /** Метки городов: те же, что в списке под секцией. */
  readonly cities: readonly HomeMapMarker[];
  /** Партнёры из CMS с координатами городов — карточки панели. */
  readonly partners: readonly NearbyPartner[];
  /** Центр текущего города пользователя: точка старта и обзор карты. */
  readonly initialCity: InitialCity | null;
  readonly allCitiesHref: string;
  readonly privacyHref: string;
  readonly botHref: string;
}

/** Leaflet обращается к `window` уже при импорте модуля — грузим его отдельным чанком. */
const HomeMapCanvas = lazy(() => import('./HomeMapCanvas'));

type AddressStatus = 'idle' | 'loading' | 'error';

interface SelectedPoint extends GeoPoint {
  readonly address: string | null;
  readonly city: string | null;
  readonly addressStatus: AddressStatus;
}

/** Пауза перед обратным геокодированием: точку можно тащить, запрос не на каждый пиксель. */
const GEOCODE_DEBOUNCE_MS = 500;

interface ReverseAddress {
  readonly address: string;
  readonly city: string | null;
}

/**
 * Стили Leaflet (15 КБ) подключаются только перед показом карты: в шапке
 * документа они не нужны и удлиняют блокирующую отрисовку цепочку CSS.
 */
function loadLeafletStyles(): Promise<void> {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = leafletStyles;
    link.dataset['homeMap'] = 'leaflet';
    link.addEventListener('load', () => resolve(), { once: true });
    link.addEventListener('error', () => resolve(), { once: true });
    document.head.append(link);
  });
}

function initialPoint(city: InitialCity | null): SelectedPoint | null {
  if (city === null) return null;
  return {
    latitude: city.latitude,
    longitude: city.longitude,
    address: null,
    city: city.name,
    addressStatus: 'loading',
  };
}

/** Адрес в панели: геокодер отвечает с задержкой, поэтому есть текст ожидания. */
function addressText(point: SelectedPoint): string {
  if (point.address !== null) return point.address;
  if (point.addressStatus === 'loading') return 'Определяем адрес…';
  if (point.addressStatus === 'error') return 'Адрес не определён — укажите его в заявке';
  return point.city ?? 'Точка на карте';
}

/** Обратное геокодирование — наш серверный эндпоинт: ключ внешнего сервиса в браузер не едет. */
async function reverseAddress(
  latitude: number,
  longitude: number,
  signal: AbortSignal,
): Promise<ReverseAddress> {
  const query = new URLSearchParams({ lat: latitude.toFixed(5), lon: longitude.toFixed(5) });
  const response = await fetch(`/api/geocode/reverse?${query.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('geocode_failed');

  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null) throw new Error('geocode_failed');
  const record = body as Record<string, unknown>;
  const address = record['address'];
  if (typeof address !== 'string' || address === '') throw new Error('geocode_failed');
  const city = record['city'];
  return { address, city: typeof city === 'string' && city !== '' ? city : null };
}

/** «Обратиться в сервис»: telefon, если он есть, иначе страница партнёра. */
function contactHref(partner: NearbyPartner): string {
  return partner.phone === null ? partner.href : telHref(partner.phone);
}

/** Место карты до загрузки Leaflet: то же, что видит страница без JavaScript. */
function MapPlaceholder({ count }: { readonly count: number }): ReactElement {
  return (
    <div className="home-map-frame__placeholder">
      <span className="home-map-frame__pill">Карта городов · {count}</span>
    </div>
  );
}

/**
 * Интерактив секции карты: панель ближайших сервисов, карта, выбор точки и
 * модалка заявки. Остров один, поэтому выбранная точка, порядок карточек и
 * форма видят одно состояние. Панель сервер отдаёт сразу — карточки и города
 * попадают в HTML без JavaScript, а Leaflet приезжает отдельным ленивым чанком.
 */
export default function HomeMapExplorer({
  cities,
  partners,
  initialCity,
  allCitiesHref,
  privacyHref,
  botHref,
}: Props) {
  const [point, setPoint] = useState<SelectedPoint | null>(() => initialPoint(initialCity));
  const [mapReady, setMapReady] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(NEARBY_PAGE_SIZE);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogPartner, setDialogPartner] = useState<NearbyPartner | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    void loadLeafletStyles().then(() => {
      if (active) setMapReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Адрес точки: дебаунс гасит лишние запросы, отмена — при переезде точки.
  useEffect(() => {
    if (point === null) return undefined;
    const { latitude, longitude } = point;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void reverseAddress(latitude, longitude, controller.signal)
        .then((result) => {
          setPoint((previous) =>
            previous !== null && previous.latitude === latitude && previous.longitude === longitude
              ? {
                  ...previous,
                  address: result.address,
                  city: result.city ?? previous.city,
                  addressStatus: 'idle',
                }
              : previous,
          );
        })
        .catch(() => {
          setPoint((previous) =>
            previous !== null && previous.latitude === latitude && previous.longitude === longitude
              ? { ...previous, addressStatus: 'error' }
              : previous,
          );
        });
    }, GEOCODE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [point?.latitude, point?.longitude]);

  const locate = useCallback(async (): Promise<GeoPoint | null> => {
    setGeoError('');
    try {
      const result = await locateUser();
      setPoint({
        latitude: result.latitude,
        longitude: result.longitude,
        address: null,
        city: null,
        addressStatus: 'loading',
      });
      return result;
    } catch (error) {
      setGeoError(error instanceof Error ? error.message : 'Не удалось определить местоположение.');
      return null;
    }
  }, []);

  const openLead = (partner: NearbyPartner | null): void => {
    setDialogPartner(partner);
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setDialogOpen(true);
  };

  const closeLead = useCallback((): void => {
    setDialogOpen(false);
    const opener = openerRef.current;
    openerRef.current = null;
    opener?.focus();
  }, []);

  const pickPoint = (next: GeoPoint): void => {
    setPoint({
      latitude: next.latitude,
      longitude: next.longitude,
      address: null,
      city: null,
      addressStatus: 'loading',
    });
  };

  const pickCity = (city: HomeMapMarker): void => {
    setPoint({
      latitude: city.latitude,
      longitude: city.longitude,
      address: null,
      city: city.name,
      addressStatus: 'loading',
    });
  };

  const changeQuery = (value: string): void => {
    setQuery(value);
    setLimit(NEARBY_PAGE_SIZE);
  };

  const list = useMemo(() => nearbyList(partners, point, query, limit), [partners, point, query, limit]);

  const card = ({ partner, km, cityName }: RankedPartner): ReactElement => (
    <article className="map-card" key={partner.slug}>
      <div className="map-card__head">
        {partner.logo === null ? (
          <span className="map-card__logo map-card__logo--monogram" aria-hidden="true">
            {partner.initials}
          </span>
        ) : (
          <img
            className="map-card__logo"
            src={partner.logo.url}
            alt=""
            width={44}
            height={44}
            loading="lazy"
            decoding="async"
          />
        )}
        <h3 className="map-card__title">{partner.name}</h3>
        {partner.discount === null ? null : <span className="map-card__discount">{partner.discount}</span>}
      </div>

      {partner.services.length === 0 ? null : (
        <ul className="map-card__services" aria-label="Услуги">
          {partner.services.slice(0, NEARBY_SERVICE_TAGS).map((service) => (
            <li className="map-card__service" key={service}>
              {service}
            </li>
          ))}
        </ul>
      )}

      {cityName === null && km === null ? null : (
        <p className="map-card__meta">
          {cityName === null ? null : <span className="map-card__city">{cityName}</span>}
          {km === null ? null : <span className="map-card__distance">{distanceLabel(km)}</span>}
        </p>
      )}

      <div className="map-card__actions">
        <button type="button" className="map-card__button" onClick={() => openLead(partner)}>
          Оставить заявку
        </button>
        <a className="map-card__link" href={contactHref(partner)}>
          Обратиться в сервис
        </a>
      </div>
    </article>
  );

  return (
    <div className="map-explorer">
      <div className="map-explorer__panel">
        <div className="map-panel__point">
          <p className="map-panel__point-label">Ваша точка</p>
          {point === null ? (
            <p className="map-panel__point-value">
              Точка не выбрана — нажмите на карту, метку города или включите геолокацию.
            </p>
          ) : (
            <>
              <p className="map-panel__point-value">{addressText(point)}</p>
              <p className="map-panel__point-coords">{formatCoords(point)}</p>
            </>
          )}
          <button type="button" className="map-panel__cta" onClick={() => openLead(null)}>
            Оставить заявку
          </button>
        </div>

        {geoError === '' ? null : (
          <p className="map-panel__message" role="alert">
            {geoError}
          </p>
        )}

        <div className="map-panel__stats">
          <p className="map-panel__stats-label">Городов на карте</p>
          <p className="map-panel__stats-value">{cities.length}</p>
          <p className="map-panel__stats-note">Техпомощь на дороге и доставка топлива</p>
          <a className="map-panel__stats-link" href={allCitiesHref}>
            Выбрать город
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="map-panel__search" role="search">
          <label className="map-panel__search-label" htmlFor="map-service-search">
            Поиск сервиса
          </label>
          <input
            id="map-service-search"
            className="map-panel__search-input"
            type="search"
            autoComplete="off"
            placeholder="Название или услуга"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
          />
          <p className="map-panel__search-status" role="status" aria-live="polite">
            {query.trim() === '' ? '' : `Найдено: ${list.total}`}
          </p>
        </div>

        {list.total === 0 ? (
          <div className="map-panel__empty">
            <p>
              {partners.length === 0
                ? 'Сервисы появятся здесь, когда партнёры добавятся в CMS.'
                : 'Ничего не нашлось — проверьте название или услугу.'}
            </p>
            <button type="button" className="map-panel__cta" onClick={() => openLead(null)}>
              Оставить заявку
            </button>
          </div>
        ) : (
          <div className="map-panel__grid">{list.items.map(card)}</div>
        )}

        {list.total > list.items.length ? (
          <button
            type="button"
            className="map-panel__more"
            onClick={() => setLimit((value) => value + NEARBY_PAGE_SIZE)}
          >
            Показать ещё
          </button>
        ) : null}
      </div>

      <div className="map-explorer__map">
        <div className="home-map-frame">
          {mapReady ? (
            <Suspense fallback={<MapPlaceholder count={cities.length} />}>
              <HomeMapCanvas
                cities={cities}
                point={point}
                pointAddress={point?.address ?? null}
                initialCity={initialCity}
                onPickPoint={pickPoint}
                onPickCity={pickCity}
                onLocate={locate}
                onOpenLead={() => openLead(null)}
              />
            </Suspense>
          ) : (
            <MapPlaceholder count={cities.length} />
          )}
        </div>
      </div>

      <MapLeadDialog
        open={dialogOpen}
        point={point}
        address={point?.address ?? null}
        city={point?.city ?? null}
        partner={dialogPartner}
        privacyHref={privacyHref}
        botHref={botHref}
        onClose={closeLead}
        onRemovePartner={() => setDialogPartner(null)}
        onLocate={locate}
      />
    </div>
  );
}
