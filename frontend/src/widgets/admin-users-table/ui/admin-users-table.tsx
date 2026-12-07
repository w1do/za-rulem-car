import { BadgeCheck, RefreshCw, RotateCcw, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useAdminPlans } from '@/entities/admin/model/use-admin-plans';
import { useAdminUsers } from '@/entities/admin/model/use-admin-users';
import { ManualSubscriptionDialog } from '@/features/admin-users/ui/manual-subscription-dialog';
import { UserRolesDialog } from '@/features/admin-users/ui/user-roles-dialog';
import { VerifyExecutorDialog } from '@/features/admin-users/ui/verify-executor-dialog';
import { roleLabels, roleOptions, subscriptionStatusLabels } from '@/shared/config/labels';
import { routes } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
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
import { Skeleton } from '@/shared/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';

export function AdminUsersTable() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 400);
  const [role, setRole] = useState('all');
  const plansQuery = useAdminPlans();

  const query = useAdminUsers({
    page,
    q: debouncedSearch.trim() || undefined,
    role: role === 'all' ? undefined : (role as (typeof roleOptions)[number]),
  });

  const users = query.data?.items ?? [];
  const plans = plansQuery.data?.items ?? [];

  const resetFilters = () => {
    setSearch('');
    setRole('all');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Поиск по email"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <Select
          value={role}
          onValueChange={(value) => {
            setRole(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Роль" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все роли</SelectItem>
            {roleOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {roleLabels[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="ghost" size="sm" onClick={resetFilters}>
          <RotateCcw className="size-4" />
          Сбросить
        </Button>
        <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
          <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
          Обновить
        </Button>
      </Card>

      {query.isError ? (
        <ErrorState
          error={query.error}
          title="Не удалось загрузить пользователей"
          onRetry={() => void query.refetch()}
        />
      ) : query.isPending ? (
        <Card className="overflow-hidden p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Роли</TableHead>
                <TableHead>Верификация</TableHead>
                <TableHead>Подписка</TableHead>
                <TableHead>Заявки</TableHead>
                <TableHead>Регистрация</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 6 }).map((_, index) => (
                <TableRow key={index}>
                  {Array.from({ length: 7 }).map((_, cellIndex) => (
                    <TableCell key={cellIndex}>
                      <Skeleton className="h-4 w-full max-w-28" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Пользователи не найдены"
          description="Измените поисковый запрос или сбросьте фильтр по роли."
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
                <TableHead>Email</TableHead>
                <TableHead>Роли</TableHead>
                <TableHead>Верификация</TableHead>
                <TableHead>Подписка</TableHead>
                <TableHead>Заявки</TableHead>
                <TableHead>Регистрация</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => {
                const isExecutor = user.roles.includes('executor');
                return (
                  <TableRow key={user.id}>
                    <TableCell className="max-w-[220px] truncate font-medium">
                      {user.email}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((userRole) => (
                          <Badge key={userRole} variant="secondary">
                            {roleLabels[userRole] ?? userRole}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {isExecutor && user.executor_verified !== null ? (
                        <Badge variant={user.executor_verified ? 'success' : 'warning'}>
                          {user.executor_verified ? 'Подтверждён' : 'Не подтверждён'}
                        </Badge>
                      ) : isExecutor ? (
                        <Badge variant="outline">Профиль не создан</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {subscriptionStatusLabels[user.subscription_status ?? 'none'] ??
                        user.subscription_status ??
                        '—'}
                    </TableCell>
                    <TableCell>{user.requests_count ?? 0}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(user.created_at)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex justify-end gap-1.5">
                        <UserRolesDialog user={user} />
                        {isExecutor ? <VerifyExecutorDialog user={user} /> : null}
                        {plans.length > 0 ? (
                          <ManualSubscriptionDialog user={user} plans={plans} />
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            asChild
                            aria-label="Тарифы"
                            title="Тарифы"
                          >
                            <Link to={routes.adminPlans}>
                              <BadgeCheck className="size-4" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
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
