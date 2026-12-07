import type { PublicRequestItem } from '@/shared/api/types/requests';

export interface RequestCluster {
  key: string;
  lat: number;
  lon: number;
  items: PublicRequestItem[];
}

function projectToWorldPixel(lat: number, lon: number, zoom: number): { x: number; y: number } {
  const scale = 256 * 2 ** zoom;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lon + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale,
  };
}

export function clusterRequests(
  requests: PublicRequestItem[],
  zoom: number,
  cellSize = 56,
): RequestCluster[] {
  const buckets = new Map<string, PublicRequestItem[]>();

  requests.forEach((request) => {
    const { x, y } = projectToWorldPixel(request.lat, request.lon, zoom);
    const key = `${Math.floor(x / cellSize)}:${Math.floor(y / cellSize)}`;
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.push(request);
    } else {
      buckets.set(key, [request]);
    }
  });

  return Array.from(buckets.entries()).map(([key, items]) => {
    const totals = items.reduce(
      (accumulator, item) => ({
        lat: accumulator.lat + item.lat,
        lon: accumulator.lon + item.lon,
      }),
      { lat: 0, lon: 0 },
    );

    return {
      key,
      lat: totals.lat / items.length,
      lon: totals.lon / items.length,
      items,
    };
  });
}
