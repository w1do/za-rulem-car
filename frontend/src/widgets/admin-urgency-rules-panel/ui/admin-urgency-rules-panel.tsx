import { Percent, RefreshCw } from 'lucide-react';
import { useMemo } from 'react';

import { useAdminUrgencyRules } from '@/entities/admin/model/use-admin-urgency-rules';
import { useMeta } from '@/entities/catalog/model/use-meta';
import { UrgencyRuleFormDialog } from '@/features/admin-urgency-rules/ui/urgency-rule-form-dialog';
import { urgencyFallbackLabels } from '@/shared/config/labels';
import { formatDate, formatMoney } from '@/shared/lib/format';
import type { PublicMetaOption } from '@/shared/api/types/catalog';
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

export function AdminUrgencyRulesPanel() {
  const { data: meta } = useMeta();
  const query = useAdminUrgencyRules();

  const urgencyOptions = useMemo<PublicMetaOption[]>(() => {
    if (meta && meta.urgency_levels.length > 0) {
      return meta.urgency_levels;
    }
    return Object.entries(urgencyFallbackLabels).map(([code, label]) => ({ code, label }));
  }, [meta]);

  const urgencyLabels = useMemo(
    () => Object.fromEntries(urgencyOptions.map((option) => [option.code, option.label])),
    [urgencyOptions],
  );

  const rules = useMemo(
    () => [...(query.data?.items ?? [])].sort((left, right) => right.version - left.version),
    [query.data],
  );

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
          <UrgencyRuleFormDialog urgencyOptions={urgencyOptions} />
        </div>
      </div>

      {rules.length === 0 ? (
        <EmptyState
          icon={Percent}
          title="Правил надбавки пока нет"
          description="Создайте первое правило: процент или фиксированную сумму для срочных заявок."
        />
      ) : (
        <Card className="overflow-hidden p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Версия</TableHead>
                <TableHead>Уровень срочности</TableHead>
                <TableHead>Тип</TableHead>
                <TableHead>Значение</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Комментарий</TableHead>
                <TableHead>Создана</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.map((rule) => (
                <TableRow key={rule.id}>
                  <TableCell className="whitespace-nowrap font-medium">v{rule.version}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {urgencyLabels[rule.urgency_level] ?? rule.urgency_level}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {rule.kind === 'percent' ? 'Процент' : 'Фиксированная сумма'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-medium">
                    {rule.kind === 'percent' ? `${rule.value}%` : formatMoney(rule.value)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={rule.is_active ? 'success' : 'outline'}>
                      {rule.is_active ? 'Активно' : 'Архив'}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[260px] truncate text-xs text-muted-foreground">
                    {rule.note ?? '—'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDate(rule.created_at)}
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
