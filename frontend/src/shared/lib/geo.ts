import { russiaBounds } from '@/shared/config/constants';

export interface LatLon {
  lat: number;
  lon: number;
}

export interface MapBounds {
  minLat: number;
  minLon: number;
  maxLat: number;
  maxLon: number;
}

export function toBboxParam(bounds: MapBounds): string {
  return [bounds.minLon, bounds.minLat, bounds.maxLon, bounds.maxLat]
    .map((value) => value.toFixed(5))
    .join(',');
}

export function formatCoordinates(lat: number, lon: number): string {
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
}

export function isServedCoordinate(lat: number, lon: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= russiaBounds.minLat &&
    lat <= russiaBounds.maxLat &&
    lon >= russiaBounds.minLon &&
    lon <= russiaBounds.maxLon
  );
}
