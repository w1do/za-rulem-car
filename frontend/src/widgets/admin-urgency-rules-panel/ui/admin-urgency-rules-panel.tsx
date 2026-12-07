import { Percent, RefreshCw } from 'lucide-react';

import { useAdminUrgencyRules } from '@/entities/admin/model/use-admin-urgency-rules';
import { UrgencyRuleFormDialog } from '@/features/admin-urgency-rules/ui/urgency-rule-form-dialog';
import { urgencyFallbackLabels } from '@/shared/config/labels';
import { formatDate, formatMoney } from '@/shared/lib/format';
import type { UrgencyAmounts } from '@/shared/api/types/admin';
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

const amountColumns: ReadonlyArray<{ key: keyof UrgencyAmounts; label: string }> = [
  { key: 'standard', label: urgencyFallbackLabels.standard ?? 'Обычная' },
  { key: 'urgent', label: urgencyFallbackLabels.urgent ?? 'Срочная' },
  { key: 'critical', label: urgencyFallbackLabels.critical ?? 'Критическая' },
];

export function AdminUrgencyRulesPanel() {
  const query = useAdminUrgencyRules();
  const rules = query.data?.items ?? [];

  if (query.isPending) {
    return (
      <Card className="space-y-3 p-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </Card>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title="Не удалось загрузить правила надбавки"
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Версии правил</h2>
          <p className="text-xs text-muted-foreground">
            Новые правила применяются только к новым заявкам. История сохраняется в снимке заявки.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
            <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Обновить
          </Button>
          <UrgencyRuleFormDialog />
        </div>
      </div>

      {rules.length === 0 ? (
        <EmptyState
          icon={Percent}
          title="Правил надбавки пока нет"
          description="Создайте первую версию: суммы надбавки в рублях для срочных и критических заявок."
        />
      ) : (
        <Card className="overflow-hidden p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Версия</TableHead>
                {amountColumns.map((column) => (
                  <TableHead key={column.key}>{column.label}</TableHead>
                ))}
                <TableHead>Действует с</TableHead>
                <TableHead>Действует по</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.map((rule) => (
                <TableRow key={rule.id}>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant="secondary">v{rule.version}</Badge>
                  </TableCell>
                  {amountColumns.map((column) => (
                    <TableCell key={column.key} className="whitespace-nowrap font-medium">
                      {formatMoney(rule.amounts[column.key])}
                    </TableCell>
                  ))}
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDate(rule.valid_from)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {rule.valid_to ? formatDate(rule.valid_to) : 'бессрочно'}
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
