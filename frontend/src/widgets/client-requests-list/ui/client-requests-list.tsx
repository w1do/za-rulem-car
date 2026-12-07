import { ClipboardList, Plus, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useMyRequests } from '@/entities/request/model/use-my-requests';
import { MyRequestCard } from '@/widgets/client-requests-list/ui/my-request-card';
import { routes } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { SkeletonCard } from '@/shared/ui/skeleton-card';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';

const activeStatuses = ['new', 'pending_payment', 'has_responses', 'accepted', 'in_progress'];
const closedStatuses = ['completed', 'cancelled', 'rejected', 'expired'];

type RequestTab = 'active' | 'closed' | 'all';

export function ClientRequestsList() {
  const [tab, setTab] = useState<RequestTab>('active');
  const query = useMyRequests();

  const requests = useMemo(() => query.data?.items ?? [], [query.data]);

  const filteredRequests = useMemo(() => {
    if (tab === 'active') {
      return requests.filter((request) => activeStatuses.includes(request.status));
    }
    if (tab === 'closed') {
      return requests.filter((request) => closedStatuses.includes(request.status));
    }
    return requests;
  }, [requests, tab]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(value) => setTab(value as RequestTab)}>
          <TabsList>
            <TabsTrigger value="active">Активные</TabsTrigger>
            <TabsTrigger value="closed">Завершённые</TabsTrigger>
            <TabsTrigger value="all">Все</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
            <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Обновить
          </Button>
          <Button size="sm" asChild>
            <Link to={routes.home}>
              <Plus className="size-4" />
              Новая заявка
            </Link>
          </Button>
        </div>
      </div>

      {query.isPending ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          title="Не удалось загрузить ваши заявки"
          onRetry={() => void query.refetch()}
        />
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={
            tab === 'closed'
              ? 'Завершённых заявок пока нет'
              : requests.length === 0
                ? 'У вас ещё нет заявок'
                : 'Нет активных заявок'
          }
          description={
            requests.length === 0
              ? 'Создайте заявку на карте — это бесплатно. Исполнители откликнутся с ценой.'
              : 'Активные заявки появятся здесь сразу после создания.'
          }
          action={
            requests.length === 0 ? (
              <Button asChild>
                <Link to={routes.home}>Создать заявку</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((request) => (
            <MyRequestCard key={request.id} request={request} />
          ))}
        </div>
      )}
    </div>
  );
}
