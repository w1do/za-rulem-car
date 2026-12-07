import { Building2, RefreshCw } from 'lucide-react';

import { useAdminPartners } from '@/entities/admin/model/use-admin-partners';
import { useSavePartner } from '@/features/admin-partners/model/use-save-partner';
import { PartnerFormDialog } from '@/features/admin-partners/ui/partner-form-dialog';
import { partnerCategoryLabels } from '@/shared/config/labels';
import { formatCoordinates } from '@/shared/lib/geo';
import { Badge } from '@/shared/ui/badge';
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

export function AdminPartnersPanel() {
  const query = useAdminPartners();
  const saveMutation = useSavePartner();
  const partners = query.data?.items ?? [];

  if (query.isPending) {
    return (
      <Card className="space-y-3 p-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </Card>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title="Не удалось загрузить партнёров"
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Партнёры</h2>
          <p className="text-xs text-muted-foreground">
            Всего: {partners.length} · карточки с адресом и ссылками показываются клиентам рядом с
            заявкой
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
            <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Обновить
          </Button>
          <PartnerFormDialog />
        </div>
      </div>

      {partners.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Партнёров пока нет"
          description="Добавьте первую полную карточку: категорию, адрес, координаты и партнёрские ссылки."
        />
      ) : (
        <Card className="overflow-hidden p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Партнёр</TableHead>
                <TableHead>Категория</TableHead>
                <TableHead>Адрес и координаты</TableHead>
                <TableHead>Ссылки</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {partners.map((partner) => (
                <TableRow key={partner.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {partner.logo_url ? (
                        <img
                          src={partner.logo_url}
                          alt={partner.name}
                          className="size-8 rounded-lg border border-border/60 object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="flex size-8 items-center justify-center rounded-lg border border-border/60 bg-secondary text-muted-foreground">
                          <Building2 className="size-4" />
                        </span>
                      )}
                      <span className="max-w-[220px] truncate font-medium">{partner.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {partnerCategoryLabels[partner.category] ?? partner.category}
                  </TableCell>
                  <TableCell className="max-w-[260px]">
                    <p className="truncate text-xs text-muted-foreground">{partner.address}</p>
                    <p className="text-[11px] text-muted-foreground/70">
                      {formatCoordinates(partner.lat, partner.lon)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{partner.links.length}</Badge>
                      {partner.links.some((link) => link.clicks !== undefined) ? (
                        <span className="whitespace-nowrap text-xs text-muted-foreground">
                          {partner.links.reduce((sum, link) => sum + (link.clicks ?? 0), 0)} перех.
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={partner.is_active}
                        disabled={saveMutation.isPending}
                        aria-label={partner.is_active ? 'Скрыть партнёра' : 'Включить партнёра'}
                        onCheckedChange={(checked) =>
                          saveMutation.mutate({
                            partnerId: partner.id,
                            payload: { is_active: checked },
                          })
                        }
                      />
                      <span className="whitespace-nowrap text-xs text-muted-foreground">
                        {partner.is_active ? 'Активен' : 'Скрыт'}
                      </span>
                      {partner.is_ad ? <Badge variant="warning">Реклама</Badge> : null}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <div className="flex justify-end">
                      <PartnerFormDialog partner={partner} />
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
