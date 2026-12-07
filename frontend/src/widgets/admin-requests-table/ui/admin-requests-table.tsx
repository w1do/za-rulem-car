import { ArrowDown, ArrowUp, ClipboardList, Flame, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useState } from 'react';

import { useAdminRequests } from '@/entities/admin/model/use-admin-requests';
import { resolveOptionLabel, useMeta } from '@/entities/catalog/model/use-meta';
import { RequestStatusBadge, UrgencyBadge } from '@/entities/request/ui/request-badges';
import { ModerateRequestDialog } from '@/features/admin-requests/ui/moderate-request-dialog';
import { RequestStatusDialog } from '@/features/admin-requests/ui/request-status-dialog';
import { PAGE_SIZE } from '@/shared/config/constants';
import {
  requestStatusOptions,
  serviceTypeFallbackLabels,
  statusLabels,
} from '@/shared/config/labels';
import { formatDateTime } from '@/shared/lib/format';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { cn } from '@/shared/lib/utils';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Input } from '@/shared/ui/input';
import { Pagination } from '@/shared/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Switch } from '@/shared/ui/switch';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';

type SortField = 'created_at' | 'responses_count' | 'urgency';

export function AdminRequestsTable() {
  const { data: meta } = useMeta();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 400);
  const [serviceType, setServiceType] = useState('all');
  const [status, setStatus] = useState('all');
  const [hot, setHot] = useState(false);
  const [sort, setSort] = useState('-created_at');

  const query = useAdminRequests({
    page,
    per_page: PAGE_SIZE,
    sort,
    q: debouncedSearch.trim() || undefined,
    service_type: serviceType === 'all' ? undefined : serviceType,
    status: status === 'all' ? undefined : status,
    hot: hot || undefined,
  });

  const requests = query.data?.items ?? [];
  const serviceOptions = meta?.service_types ?? [];

  const toggleSort = (field: SortField) => {
    setSort((current) => (current === `-${field}` ? field : `-${field}`));
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setServiceType('all');
    setStatus('all');
    setHot(false);
    setSort('-created_at');
    setPage(1);
  };

  const renderSortIcon = (field: SortField) => {
    if (sort === `-${field}`) {
      return <ArrowDown className="size-3" />;
    }
    if (sort === field) {
      return <ArrowUp className="size-3" />;
    }
    return null;
  };

  return (
    <div className="space-y-4">
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Поиск: контакт, email, комментарий"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <Select
            value={serviceType}
            onValueChange={(value) => {
              setServiceType(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Услуга" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все услуги</SelectItem>
              {serviceOptions.map((option) => (
                <SelectItem key={option.code} value={option.code}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Статус" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все статусы</SelectItem>
              {requestStatusOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {statusLabels[option] ?? option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2 rounded-lg border border-border/70 px-3 py-2">
            <Flame className={hot ? 'size-4 text-primary' : 'size-4 text-muted-foreground'} />
            <span className="text-xs">Горячие</span>
            <Switch
              checked={hot}
              onCheckedChange={(value) => {
                setHot(value);
                setPage(1);
              }}
            />
          </div>

          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="size-4" />
            Сбросить
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
            <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Обновить
          </Button>
        </div>
      </Card>

      {query.isError ? (
        <ErrorState
          error={query.error}
          title="Не удалось загрузить заявки"
          onRetry={() => void query.refetch()}
        />
      ) : query.isPending ? (
        <Card className="overflow-hidden p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Услуга</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Срочность</TableHead>
                <TableHead>Отклики</TableHead>
                <TableHead>Создана</TableHead>
                <TableHead className="hidden lg:table-cell">Автор</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 6 }).map((_, index) => (
                <TableRow key={index}>
                  {Array.from({ length: 8 }).map((_, cellIndex) => (
                    <TableCell key={cellIndex}>
                      <Skeleton className="h-4 w-full max-w-28" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Заявки не найдены"
          description="Измените фильтры или сбросьте их, чтобы увидеть все заявки."
          action={
            <Button variant="outline" onClick={resetFilters}>
              Сбросить фильтры
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Услуга</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 uppercase tracking-wide transition-colors hover:text-foreground"
                    onClick={() => toggleSort('urgency')}
                  >
                    Срочность
                    {renderSortIcon('urgency')}
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 uppercase tracking-wide transition-colors hover:text-foreground"
                    onClick={() => toggleSort('responses_count')}
                  >
                    Отклики
                    {renderSortIcon('responses_count')}
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 uppercase tracking-wide transition-colors hover:text-foreground"
                    onClick={() => toggleSort('created_at')}
                  >
                    Создана
                    {renderSortIcon('created_at')}
                  </button>
                </TableHead>
                <TableHead className="hidden lg:table-cell">Автор</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => (
                <TableRow
                  key={request.id}
                  className={cn(request.is_hot && 'bg-warning/[0.05]')}
                >
                  <TableCell className="whitespace-nowrap font-medium">
                    <span className="inline-flex items-center gap-1">
                      {request.is_hot ? <Flame className="size-3.5 text-warning" /> : null}
                      #{request.id}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {resolveOptionLabel(meta?.service_types, request.service_type, serviceTypeFallbackLabels)}
                  </TableCell>
                  <TableCell>
                    <RequestStatusBadge status={request.status} />
                  </TableCell>
                  <TableCell>
                    <UrgencyBadge urgency={request.urgency} />
                  </TableCell>
                  <TableCell>
                    <Badge variant={request.responses_count > 0 ? 'secondary' : 'outline'}>
                      {request.responses_count}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDateTime(request.created_at)}
                  </TableCell>
                  <TableCell className="hidden max-w-[180px] truncate text-xs text-muted-foreground lg:table-cell">
                    {request.author_email ??
                      request.user_email ??
                      request.contact_phone ??
                      '—'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <div className="flex justify-end gap-1.5">
                      <ModerateRequestDialog request={request} />
                      <RequestStatusDialog request={request} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {query.data ? (
        <Pagination
          page={query.data.page}
          perPage={query.data.per_page}
          total={query.data.total}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
