import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet';

import { resolveOptionLabel, useMeta } from '@/entities/catalog/model/use-meta';
import { UrgencyBadge } from '@/entities/request/ui/request-badges';
import { clusterRequests } from '@/widgets/requests-map/model/cluster-requests';
import type { RequestCluster } from '@/widgets/requests-map/model/cluster-requests';
import { RUSSIA_MAP_CENTER, RUSSIA_MAP_ZOOM } from '@/shared/config/constants';
import { serviceTypeFallbackLabels } from '@/shared/config/labels';
import { formatDateTime } from '@/shared/lib/format';
import type { LatLon, MapBounds } from '@/shared/lib/geo';
import { cn } from '@/shared/lib/utils';
import type { PublicRequestItem } from '@/shared/api/types/requests';

import './requests-map.css';

const pinIcons: Record<'normal' | 'urgent' | 'critical', L.DivIcon> = {
  normal: L.divIcon({
    className: 'zr-marker',
    html: '<span class="zr-pin"></span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  }),
  urgent: L.divIcon({
    className: 'zr-marker',
    html: '<span class="zr-pin zr-pin--urgent"></span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  }),
  critical: L.divIcon({
    className: 'zr-marker',
    html: '<span class="zr-pin zr-pin--critical"></span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  }),
};

const clusterIcons = new Map<number, L.DivIcon>();

function toMapBounds(bounds: L.LatLngBounds): MapBounds {
  const southWest = bounds.getSouthWest();
  const northEast = bounds.getNorthEast();
  return {
    minLat: southWest.lat,
    minLon: southWest.lng,
    maxLat: northEast.lat,
    maxLon: northEast.lng,
  };
}

function getPinIcon(urgency: string): L.DivIcon {
  if (urgency === 'urgent') {
    return pinIcons.urgent;
  }
  if (urgency === 'critical') {
    return pinIcons.critical;
  }
  return pinIcons.normal;
}

const pickIcon = L.divIcon({
  className: 'zr-pick',
  html: '<span class="zr-pick__ring"></span>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

function getClusterIcon(count: number): L.DivIcon {
  const cached = clusterIcons.get(count);
  if (cached) {
    return cached;
  }
  const icon = L.divIcon({
    className: 'zr-cluster',
    html: `<span class="zr-cluster__bubble">${count > 99 ? '99+' : count}</span>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
  clusterIcons.set(count, icon);
  return icon;
}

function RequestPopup({ request }: { request: PublicRequestItem }) {
  const { data: meta } = useMeta();
  const serviceLabel = resolveOptionLabel(
    meta?.service_types,
    request.service_type,
    serviceTypeFallbackLabels,
  );

  return (
    <Popup>
      <div className="min-w-[180px] space-y-1.5">
        <p className="text-sm font-semibold text-foreground">{serviceLabel}</p>
        <div className="flex flex-wrap gap-1">
          <UrgencyBadge urgency={request.urgency} />
        </div>
        <p className="text-muted-foreground">
          {formatDateTime(request.created_at)} · {request.responses_count} откл.
        </p>
        <p className="text-muted-foreground/80">
          {request.lat.toFixed(3)}, {request.lon.toFixed(3)}
        </p>
      </div>
    </Popup>
  );
}

function RequestsLayer({ requests, zoom }: { requests: PublicRequestItem[]; zoom: number }) {
  const map = useMap();
  const clusters = useMemo(() => clusterRequests(requests, zoom), [requests, zoom]);

  return (
    <>
      {clusters.map((cluster: RequestCluster) => {
        const singleRequest = cluster.items.length === 1 ? cluster.items[0] : undefined;

        if (singleRequest) {
          return (
            <Marker
              key={`request-${singleRequest.id}`}
              position={[singleRequest.lat, singleRequest.lon]}
              icon={getPinIcon(singleRequest.urgency)}
              zIndexOffset={200}
            >
              <RequestPopup request={singleRequest} />
            </Marker>
          );
        }

        return (
          <Marker
            key={`cluster-${cluster.key}`}
            position={[cluster.lat, cluster.lon]}
            icon={getClusterIcon(cluster.items.length)}
            zIndexOffset={100}
            eventHandlers={{
              click: () => {
                map.flyTo([cluster.lat, cluster.lon], Math.min(zoom + 2, 14), {
                  duration: 0.6,
                });
              },
            }}
          />
        );
      })}
    </>
  );
}

interface MapInteractionProps {
  onBoundsChange?: (bounds: MapBounds) => void;
  onZoomChange: (zoom: number) => void;
  onPickPoint?: (point: LatLon) => void;
}

function MapInteraction({ onBoundsChange, onZoomChange, onPickPoint }: MapInteractionProps) {
  const map = useMap();
  const handlersRef = useRef({ onBoundsChange, onZoomChange, onPickPoint });
  handlersRef.current = { onBoundsChange, onZoomChange, onPickPoint };

  useEffect(() => {
    handlersRef.current.onBoundsChange?.(toMapBounds(map.getBounds()));
    handlersRef.current.onZoomChange(map.getZoom());
  }, [map]);

  useMapEvents({
    moveend: () => {
      handlersRef.current.onBoundsChange?.(toMapBounds(map.getBounds()));
      handlersRef.current.onZoomChange(map.getZoom());
    },
    click: (event) => {
      handlersRef.current.onPickPoint?.({ lat: event.latlng.lat, lon: event.latlng.lng });
    },
  });

  return null;
}

export interface RequestsMapProps {
  requests: PublicRequestItem[];
  selectedPoint?: LatLon | null;
  onPickPoint?: (point: LatLon) => void;
  onBoundsChange?: (bounds: MapBounds) => void;
  center?: LatLon;
  zoom?: number;
  className?: string;
}

export function RequestsMap({
  requests,
  selectedPoint = null,
  onPickPoint,
  onBoundsChange,
  center = RUSSIA_MAP_CENTER,
  zoom = RUSSIA_MAP_ZOOM,
  className,
}: RequestsMapProps) {
  const [currentZoom, setCurrentZoom] = useState(zoom);

  return (
    <div
      className={cn(
        'zr-map relative h-full min-h-[360px] overflow-hidden rounded-xl border border-border/60 bg-surface',
        onPickPoint ? 'zr-map--pickable' : undefined,
        className,
      )}
    >
      <MapContainer
        center={[center.lat, center.lon]}
        zoom={zoom}
        minZoom={2}
        maxZoom={18}
        scrollWheelZoom={false}
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        <MapInteraction
          onBoundsChange={onBoundsChange}
          onZoomChange={setCurrentZoom}
          onPickPoint={onPickPoint}
        />
        <RequestsLayer requests={requests} zoom={currentZoom} />
        {selectedPoint ? (
          <Marker
            position={[selectedPoint.lat, selectedPoint.lon]}
            icon={pickIcon}
            interactive={false}
            zIndexOffset={800}
          />
        ) : null}
        <ZoomControl position="bottomright" />
      </MapContainer>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-background/50 to-transparent" />
    </div>
  );
}
