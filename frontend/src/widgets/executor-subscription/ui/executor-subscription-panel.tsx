import { CalendarClock, CheckCircle2, Wallet } from 'lucide-react';

import { useExecutorSubscription } from '@/entities/executor/model/use-executor-subscription';
import { useBillingPlans } from '@/entities/plan/model/use-billing-plans';
import { PlanCard } from '@/entities/plan/ui/plan-card';
import { SubscribeButton } from '@/features/executor-subscription/ui/subscribe-button';
import { subscriptionStatusLabels } from '@/shared/config/labels';
import { getErrorStatus } from '@/shared/lib/errors';
import { formatDate } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { SkeletonCard } from '@/shared/ui/skeleton-card';

export function ExecutorSubscriptionPanel() {
  const subscriptionQuery = useExecutorSubscription();
  const plansQuery = useBillingPlans();

  if (subscriptionQuery.isPending || plansQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 rounded-xl" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <SkeletonCard className="h-64" />
          <SkeletonCard className="h-64" />
          <SkeletonCard className="h-64" />
        </div>
      </div>
    );
  }

  if (plansQuery.isError) {
    return (
      <ErrorState
        error={plansQuery.error}
        title="Не удалось загрузить тарифы"
        onRetry={() => void plansQuery.refetch()}
      />
    );
  }

  const subscriptionErrorStatus = getErrorStatus(subscriptionQuery.error);
  if (subscriptionQuery.isError && subscriptionErrorStatus !== 404) {
    return (
      <ErrorState
        error={subscriptionQuery.error}
        title="Не удалось загрузить статус подписки"
        onRetry={() => void subscriptionQuery.refetch()}
      />
    );
  }

  const plans = (plansQuery.data?.items ?? []).filter((plan) => plan.is_active !== false);
  const subscription = subscriptionQuery.data;
  const isActive = subscription?.status === 'active';
  const currentPlan = plans.find((plan) => plan.code === subscription?.plan_code);

  return (
    <div className="space-y-6">
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={
              isActive
                ? 'flex size-11 items-center justify-center rounded-xl border border-success/30 bg-success/10 text-success'
                : 'flex size-11 items-center justify-center rounded-xl border border-warning/30 bg-warning/10 text-warning'
            }
          >
            {isActive ? <CheckCircle2 className="size-5" /> : <Wallet className="size-5" />}
          </span>
          <div className="space-y-1">
            <p className="text-base font-semibold">
              {isActive ? 'Подписка активна' : 'Подписка не активна'}
            </p>
            <p className="text-sm text-muted-foreground">
              {isActive
                ? currentPlan
                  ? `Тариф «${currentPlan.name}»${subscription?.expires_at ? ` · до ${formatDate(subscription.expires_at)}` : ''}`
                  : `Тариф ${subscription?.plan_code ?? ''}`
                : 'Выберите тариф ниже — доступ к заявкам откроется после подтверждения оплаты.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isActive ? 'success' : 'warning'}>
            {subscriptionStatusLabels[subscription?.status ?? 'none'] ?? subscription?.status}
          </Badge>
          {isActive && subscription?.expires_at ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarClock className="size-3.5" />
              {formatDate(subscription.expires_at)}
            </span>
          ) : null}
        </div>
      </Card>

      {plans.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Тарифы пока не опубликованы"
          description="Администратор ещё не добавил планы подписки. Загляните позже."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => {
            const isCurrentPlan = isActive && plan.code === subscription?.plan_code;
            return (
              <PlanCard
                key={plan.code}
                plan={plan}
                highlighted={isCurrentPlan}
                action={
                  <SubscribeButton
                    planCode={plan.code}
                    label={isCurrentPlan ? 'Продлить' : 'Подключить'}
                  />
                }
              />
            );
          })}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Оплата проходит через платёжный шлюз. Подписка активируется только после подтверждения
        платежа — обычно в течение минуты.
      </p>
    </div>
  );
}
