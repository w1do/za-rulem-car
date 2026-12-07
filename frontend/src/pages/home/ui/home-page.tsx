import { MapPinned, RefreshCw, Signal } from 'lucide-react';
import { Suspense, lazy, useCallback, useMemo, useState } from 'react';

import { useMeta } from '@/entities/catalog/model/use-meta';
import { usePublicRequests } from '@/entities/request/model/use-public-requests';
import { RequestCard } from '@/entities/request/ui/request-card';
import { ServiceTypeFilter } from '@/features/request-filter/ui/service-type-filter';
import { RequestCreateForm } from '@/features/create-request/ui/request-create-form';
import { NearbyPartners } from '@/widgets/nearby-partners/ui/nearby-partners';
import { PromoBanners } from '@/widgets/promo-banners/ui/promo-banners';
import { RequestsMapSkeleton } from '@/widgets/requests-map/ui/requests-map-skeleton';
import { DEFAULT_MAP_CENTER } from '@/shared/config/constants';
import { pluralizeRu } from '@/shared/lib/format';
import { toBboxParam } from '@/shared/lib/geo';
import type { LatLon, MapBounds } from '@/shared/lib/geo';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { SkeletonCard } from '@/shared/ui/skeleton-card';

const RequestsMap = lazy(() =>
  import('@/widgets/requests-map').then((module) => ({ default: module.RequestsMap })),
);

export function HomePage() {
  const [serviceType, setServiceType] = useState<string | undefined>(undefined);
  const [selectedPoint, setSelectedPoint] = useState<LatLon | null>(null);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const { data: meta } = useMeta();

  const bbox = bounds ? toBboxParam(bounds) : '';
  const requestsQuery = usePublicRequests({ bbox, service_type: serviceType }, bounds !== null);

  const handleBoundsChange = useCallback((nextBounds: MapBounds) => {
    setBounds(nextBounds);
  }, []);

  const handlePickPoint = useCallback((point: LatLon) => {
    setSelectedPoint(point);
  }, []);

  const requests = useMemo(() => requestsQuery.data?.items ?? [], [requestsQuery.data]);
  const latestRequests = useMemo(
    () =>
      [...requests]
        .sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime())
        .slice(0, 6),
    [requests],
  );

  const partnersCenter = selectedPoint ?? DEFAULT_MAP_CENTER;

  return (
    <div className="container space-y-12 py-8">
      <section className="animate-slide-up space-y-4">
        <Badge variant="secondary">
          <Signal className="size-3" />
          Вся Россия · заявки в реальном времени
        </Badge>
        <h1 className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Доставка топлива и <span className="text-gradient">техпомощь рядом</span>
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Поставьте точку на карте — проверенные исполнители увидят заявку и откликнутся со своей
          ценой. Для клиентов бесплатно, оплата — только за срочность.
        </p>
      </section>

      <section className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="relative h-full overflow-hidden rounded-xl p-0">
          <div className="absolute left-3 top-3 z-[600] max-w-[calc(100%-1.5rem)]">
            <div className="glass-strong rounded-xl px-2 py-1.5">
              <ServiceTypeFilter
                options={meta?.service_types ?? []}
                value={serviceType}
                onChange={setServiceType}
              />
            </div>
          </div>

          <Suspense
            fallback={<RequestsMapSkeleton className="h-[420px] rounded-xl sm:h-[520px] lg:h-full lg:min-h-[640px]" />}
          >
            <RequestsMap
              className="h-[420px] rounded-xl border-0 sm:h-[520px] lg:h-full lg:min-h-[640px]"
              requests={requests}
              selectedPoint={selectedPoint}
              onPickPoint={handlePickPoint}
              onBoundsChange={handleBoundsChange}
            />
          </Suspense>

          <div className="pointer-events-none absolute bottom-3 left-3 z-[600] max-w-[calc(100%-5rem)]">
            <div className="glass-strong flex items-center gap-2 rounded-lg px-3 py-2 text-xs">
              <MapPinned className="size-3.5 shrink-0 text-primary" />
              {requestsQuery.isPending ? (
                <span className="text-muted-foreground">Загружаем заявки…</span>
              ) : requestsQuery.isError ? (
                <span className="text-destructive">Не удалось загрузить заявки</span>
              ) : (
                <span className="text-muted-foreground">
                  На карте: <span className="font-medium text-foreground">{requests.length}</span>{' '}
                  {pluralizeRu(requests.length, ['заявка', 'заявки', 'заявок'])}
                </span>
              )}
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <RequestCreateForm
            point={selectedPoint}
            onClearPoint={() => setSelectedPoint(null)}
            onCreated={() => setSelectedPoint(null)}
          />
          <div className="glass flex items-center gap-3 rounded-xl p-4 text-xs text-muted-foreground">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
              <Signal className="size-4" />
            </span>
            <p>
              Исполнители видят заявку после верификации и подписки. Отклики с ценой появятся в
              кабинете клиента.
            </p>
          </div>
        </div>
      </section>

      <section className="animate-slide-up space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">Последние заявки</h2>
            <p className="text-sm text-muted-foreground">
              Что происходит на карте прямо сейчас.
            </p>
          </div>
          {requestsQuery.isFetching && !requestsQuery.isPending ? (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <RefreshCw className="size-3.5 animate-spin" />
              Обновляем
            </span>
          ) : null}
        </div>

        {requestsQuery.isPending ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : requestsQuery.isError ? (
          <ErrorState
            error={requestsQuery.error}
            title="Не удалось загрузить заявки"
            onRetry={() => void requestsQuery.refetch()}
          />
        ) : latestRequests.length === 0 ? (
          <EmptyState
            icon={MapPinned}
            title="На карте пока нет заявок"
            description="Поставьте точку на карте и создайте первую заявку — исполнители получат её сразу."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {latestRequests.map((request) => (
              <RequestCard key={request.id} request={request} />
            ))}
          </div>
        )}
      </section>

      <NearbyPartners center={partnersCenter} hasSelectedPoint={selectedPoint !== null} />

      <PromoBanners />
    </div>
  );
}
