import { Building2 } from 'lucide-react';

import { useNearbyPartners } from '@/entities/catalog/model/use-nearby-partners';
import { PartnerCard } from '@/entities/catalog/ui/partner-card';
import { DEFAULT_PARTNERS_RADIUS_KM } from '@/shared/config/constants';
import type { LatLon } from '@/shared/lib/geo';
import { SkeletonCard } from '@/shared/ui/skeleton-card';
import { ErrorState } from '@/shared/ui/error-state';
import { EmptyState } from '@/shared/ui/empty-state';

interface NearbyPartnersProps {
  center: LatLon;
  hasSelectedPoint: boolean;
}

export function NearbyPartners({ center, hasSelectedPoint }: NearbyPartnersProps) {
  const query = useNearbyPartners({
    lat: center.lat,
    lon: center.lon,
    radius_km: DEFAULT_PARTNERS_RADIUS_KM,
  });

  return (
    <section className="animate-slide-up space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">Ближайшие партнёры</h2>
          <p className="text-sm text-muted-foreground">
            {hasSelectedPoint
              ? 'Автосервисы, заправки и службы рядом с вашей точкой.'
              : 'Пока точка не выбрана — показываем партнёров в Москве.'}
          </p>
        </div>
        {query.data ? (
          <p className="text-xs text-muted-foreground">Найдено: {query.data.items.length}</p>
        ) : null}
      </div>

      {query.isPending ? (
        <div className="grid gap-3 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          title="Не удалось загрузить партнёров"
          onRetry={() => void query.refetch()}
        />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Партнёров рядом пока нет"
          description="Мы подключаем автосервисы и службы по всей России. Попробуйте выбрать другую точку."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {query.data.items.map((partner) => (
            <PartnerCard key={partner.id} partner={partner} />
          ))}
        </div>
      )}
    </section>
  );
}
