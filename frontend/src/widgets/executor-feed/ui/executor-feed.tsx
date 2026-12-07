import { Inbox, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useMeta } from '@/entities/catalog/model/use-meta';
import { useExecutorRequests } from '@/entities/request/model/use-executor-requests';
import { RequestCard } from '@/entities/request/ui/request-card';
import { RespondDialog } from '@/features/executor-response/ui/respond-dialog';
import { WithdrawResponseButton } from '@/features/executor-response/ui/withdraw-response-button';
import { ServiceTypeFilter } from '@/features/request-filter/ui/service-type-filter';
import { AccessGate } from '@/widgets/executor-feed/ui/access-gate';
import { routes } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';

const openStatuses = ['new', 'has_responses', 'pending_payment'];
import { getErrorStatus } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { SkeletonCard } from '@/shared/ui/skeleton-card';

export function ExecutorFeed() {
  const [serviceType, setServiceType] = useState<string | undefined>(undefined);
  const { data: meta } = useMeta();
  const query = useExecutorRequests({ service_type: serviceType });

  const requests = query.data?.items ?? [];
  const errorStatus = getErrorStatus(query.error);

  const hasFilters = useMemo(() => serviceType !== undefined, [serviceType]);

  if (errorStatus === 402) {
    return <AccessGate kind="subscription" />;
  }

  if (errorStatus === 403) {
    return <AccessGate kind="verification" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ServiceTypeFilter
          options={meta?.service_types ?? []}
          value={serviceType}
          onChange={setServiceType}
          allLabel="Все услуги"
        />
        <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
          <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
          Обновить
        </Button>
      </div>

      {!query.isPending && !query.isError ? (
        <p className="text-xs text-muted-foreground">
          Доступно заявок: <span className="font-medium text-foreground">{requests.length}</span>
        </p>
      ) : null}

      {query.isPending ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          title="Не удалось загрузить ленту заявок"
          onRetry={() => void query.refetch()}
        />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={hasFilters ? 'По этому фильтру заявок нет' : 'Активных заявок пока нет'}
          description={
            hasFilters
              ? 'Попробуйте выбрать другой тип услуги или обновить ленту.'
              : 'Новые заявки появятся здесь автоматически. Лента обновляется при каждом заходе.'
          }
        />
      ) : (
        <div className="space-y-3">
          {requests.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              actions={
                request.is_masked ? (
                  <>
                    <span className="text-xs text-muted-foreground">
                      Контакты скрыты до подтверждения доступа
                    </span>
                    <Button variant="outline" size="sm" asChild>
                      <Link to={routes.executorSubscription}>Оформить доступ</Link>
                    </Button>
                  </>
                ) : request.my_response_id ? (
                  <>
                    <Badge variant="success">
                      {request.my_response_price_minor
                        ? `Отклик · ${formatMoney(request.my_response_price_minor)}`
                        : 'Вы откликнулись'}
                    </Badge>
                    <WithdrawResponseButton responseId={request.my_response_id} />
                  </>
                ) : openStatuses.includes(request.status) ? (
                  <RespondDialog request={request} />
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Отклики закрыты — заявка в работе
                  </span>
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
