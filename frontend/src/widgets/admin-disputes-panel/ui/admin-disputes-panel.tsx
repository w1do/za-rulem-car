import { MessageSquareWarning, RefreshCw } from 'lucide-react';

import { useAdminDisputes } from '@/entities/admin/model/use-admin-disputes';
import { DisputeStatusDialog } from '@/features/admin-disputes/ui/dispute-status-dialog';
import { disputeReasonLabels, disputeStatusLabels } from '@/shared/config/labels';
import { formatDateTime } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';

const statusTones: Record<string, 'warning' | 'default' | 'success' | 'destructive'> = {
  open: 'warning',
  in_review: 'default',
  resolved: 'success',
  rejected: 'destructive',
};

export function AdminDisputesPanel() {
  const query = useAdminDisputes();
  const disputes = query.data?.items ?? [];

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
        title="Не удалось загрузить споры"
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Обращения клиентов</h2>
          <p className="text-xs text-muted-foreground">
            Всего: {disputes.length} · решения и комментарии сохраняются в истории
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
          <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
          Обновить
        </Button>
      </div>

      {disputes.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="Споров пока нет"
          description="Обращения клиентов появятся здесь сразу после открытия спора."
        />
      ) : (
        <Card className="overflow-hidden p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Спор</TableHead>
                <TableHead>Заявка</TableHead>
                <TableHead>Пользователь</TableHead>
                <TableHead>Причина</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Создан</TableHead>
                <TableHead>Решение</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {disputes.map((dispute) => (
                <TableRow key={dispute.id}>
                  <TableCell className="whitespace-nowrap font-medium">#{dispute.id}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    #{dispute.request_id}
                  </TableCell>
                  <TableCell className="max-w-[180px] truncate text-xs text-muted-foreground">
                    {dispute.user_email ?? (dispute.user_id ? `ID ${dispute.user_id}` : '—')}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {disputeReasonLabels[dispute.reason] ?? dispute.reason}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusTones[dispute.status] ?? 'secondary'}>
                      {disputeStatusLabels[dispute.status] ?? dispute.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDateTime(dispute.created_at)}
                  </TableCell>
                  <TableCell
                    className="max-w-[220px] truncate text-xs text-muted-foreground"
                    title={dispute.resolution_comment ?? dispute.comment ?? undefined}
                  >
                    {dispute.resolution_comment ?? dispute.comment ?? '—'}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <DisputeStatusDialog dispute={dispute} />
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
