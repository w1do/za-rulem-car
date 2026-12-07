import { CreditCard, RefreshCw } from 'lucide-react';
import { useAdminPlans } from '@/entities/admin/model/use-admin-plans';
import { useSavePlan } from '@/features/admin-plans/model/use-save-plan';
import { PlanFormDialog } from '@/features/admin-plans/ui/plan-form-dialog';
import { planIntervalOptions } from '@/shared/config/labels';
import { formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { Switch } from '@/shared/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';

const intervalLabels = Object.fromEntries(
  planIntervalOptions.map((option) => [option.value, option.label]),
) as Record<string, string>;

export function AdminPlansPanel() {
  const query = useAdminPlans();
  const saveMutation = useSavePlan();
  const plans = query.data?.items ?? [];

  if (query.isPending) {
    return (
      <Card className="space-y-3 p-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </Card>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title="Не удалось загрузить тарифы"
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Планы подписки</h2>
          <p className="text-xs text-muted-foreground">
            Всего: {plans.length} · исполнители видят только активные тарифы
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
            <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Обновить
          </Button>
          <PlanFormDialog />
        </div>
      </div>

      {plans.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Тарифов пока нет"
          description="Создайте первый план подписки — он сразу появится у исполнителей."
        />
      ) : (
        <Card className="overflow-hidden p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Название</TableHead>
                <TableHead>Код</TableHead>
                <TableHead>Цена</TableHead>
                <TableHead>Период</TableHead>
                <TableHead>Возможности</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell className="font-medium">{plan.name}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {plan.code}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatMoney(plan.price_minor)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {intervalLabels[plan.interval] ?? plan.interval}
                  </TableCell>
                  <TableCell>
                    {plan.features && plan.features.length > 0 ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="secondary" className="cursor-default">
                            {plan.features.length}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                          <ul className="space-y-1">
                            {plan.features.map((feature) => (
                              <li key={feature}>{feature}</li>
                            ))}
                          </ul>
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={plan.is_active}
                        disabled={saveMutation.isPending}
                        aria-label={plan.is_active ? 'Скрыть тариф' : 'Опубликовать тариф'}
                        onCheckedChange={(checked) =>
                          saveMutation.mutate({ planId: plan.id, payload: { is_active: checked } })
                        }
                      />
                      <span className="text-xs text-muted-foreground">
                        {plan.is_active ? 'Активен' : 'Скрыт'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <PlanFormDialog plan={plan} />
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
