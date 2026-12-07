import { BadgeCheck, ClipboardList, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useExecutorProfile } from '@/entities/executor/model/use-executor-profile';
import { useExecutorSubscription } from '@/entities/executor/model/use-executor-subscription';
import { useSession } from '@/entities/session/model/use-session';
import { ExecutorProfileForm } from '@/features/executor-profile/ui/executor-profile-form';
import { VerificationForm } from '@/features/executor-profile/ui/verification-form';
import {
  subscriptionStatusLabels,
  verificationStatusLabels,
} from '@/shared/config/labels';
import { routes } from '@/shared/config/routes';
import { getErrorStatus } from '@/shared/lib/errors';
import { formatDate } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';

export function ExecutorProfilePanel() {
  const { user } = useSession();
  const profileQuery = useExecutorProfile();
  const subscriptionQuery = useExecutorSubscription();

  const profileErrorStatus = getErrorStatus(profileQuery.error);
  const isProfileMissing = profileErrorStatus === 404;

  if (profileQuery.isPending) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (profileQuery.isError && !isProfileMissing) {
    return (
      <ErrorState
        error={profileQuery.error}
        title="Не удалось загрузить профиль исполнителя"
        onRetry={() => void profileQuery.refetch()}
      />
    );
  }

  const profile = profileQuery.data;
  const subscription = subscriptionQuery.data;
  const verificationStatus = profile?.verification_status ?? 'none';

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <ExecutorProfileForm key={profile?.user_id ?? 'new'} profile={profile} />
        <VerificationForm key={`verification-${profile?.user_id ?? 'new'}`} profile={profile} />
      </div>

      <div className="space-y-4">
        <Card className="space-y-4 p-5">
          <div className="space-y-1">
            <p className="text-base font-semibold">Статус исполнителя</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-muted-foreground">
                <BadgeCheck className="size-4" />
                Верификация
              </span>
              <Badge
                variant={
                  verificationStatus === 'approved'
                    ? 'success'
                    : verificationStatus === 'rejected'
                      ? 'destructive'
                      : 'secondary'
                }
              >
                {verificationStatusLabels[verificationStatus] ?? verificationStatus}
              </Badge>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Wallet className="size-4" />
                Подписка
              </span>
              <Badge variant={subscription?.status === 'active' ? 'success' : 'secondary'}>
                {subscriptionStatusLabels[subscription?.status ?? 'none'] ?? subscription?.status}
              </Badge>
            </div>

            {subscription?.status === 'active' && subscription.expires_at ? (
              <p className="text-xs text-muted-foreground">
                Действует до {formatDate(subscription.expires_at)}
                {subscription.plan_code ? ` · тариф ${subscription.plan_code}` : ''}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 border-t border-border/60 pt-4">
            <Button asChild variant="outline" size="sm">
              <Link to={routes.executorSubscription}>Управлять подпиской</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to={routes.executorRequests}>
                <ClipboardList className="size-4" />
                Перейти к ленте заявок
              </Link>
            </Button>
          </div>
        </Card>

        <Card className="space-y-3 p-5 text-sm">
          <p className="font-medium">Как открыть доступ</p>
          <ol className="list-decimal space-y-2 pl-4 text-muted-foreground">
            <li>Заполните профиль: название, услуги и базу выезда.</li>
            <li>Отправьте документы на верификацию.</li>
            <li>Оформите подписку — и лента откроется сразу после оплаты.</li>
          </ol>
        </Card>
      </div>
    </div>
  );
}
