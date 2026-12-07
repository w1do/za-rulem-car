import { Image, RefreshCw } from 'lucide-react';

import { useAdminBanners } from '@/entities/admin/model/use-admin-banners';
import { useSaveBanner } from '@/features/admin-banners/model/use-save-banner';
import { BannerFormDialog } from '@/features/admin-banners/ui/banner-form-dialog';
import { bannerPlacementLabels } from '@/shared/config/labels';
import { formatDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { Switch } from '@/shared/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';

export function AdminBannersPanel() {
  const query = useAdminBanners();
  const saveMutation = useSaveBanner();
  const banners = query.data?.items ?? [];

  if (query.isPending) {
    return (
      <Card className="space-y-3 p-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-14 w-full" />
        ))}
      </Card>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title="Не удалось загрузить баннеры"
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Баннеры</h2>
          <p className="text-xs text-muted-foreground">
            Всего: {banners.length} · показ ограничен периодом и местом на сайте
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
            <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Обновить
          </Button>
          <BannerFormDialog />
        </div>
      </div>

      {banners.length === 0 ? (
        <EmptyState
          icon={Image}
          title="Баннеров пока нет"
          description="Добавьте рекламный баннер с картинкой, ссылкой и периодом показа."
        />
      ) : (
        <Card className="overflow-hidden p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Баннер</TableHead>
                <TableHead>Место показа</TableHead>
                <TableHead>Период</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {banners.map((banner) => (
                <TableRow key={banner.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {banner.image_url ? (
                        <img
                          src={banner.image_url}
                          alt={banner.title}
                          className="h-9 w-16 rounded-md border border-border/60 object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="flex h-9 w-16 items-center justify-center rounded-md border border-border/60 bg-secondary text-muted-foreground">
                          <Image className="size-4" />
                        </span>
                      )}
                      <span className="max-w-[240px] truncate font-medium">{banner.title}</span>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {bannerPlacementLabels[banner.placement] ?? banner.placement}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {banner.valid_from || banner.valid_to
                      ? `${banner.valid_from ? formatDate(banner.valid_from) : '—'} — ${
                          banner.valid_to ? formatDate(banner.valid_to) : 'бессрочно'
                        }`
                      : 'Бессрочно'}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={banner.is_active}
                        disabled={saveMutation.isPending}
                        aria-label={banner.is_active ? 'Скрыть баннер' : 'Включить баннер'}
                        onCheckedChange={(checked) =>
                          saveMutation.mutate({
                            bannerId: banner.id,
                            payload: { is_active: checked },
                          })
                        }
                      />
                      <span className="text-xs text-muted-foreground">
                        {banner.is_active ? 'Активен' : 'Скрыт'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <BannerFormDialog banner={banner} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
