import { ArrowLeft, ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';

import { resolveOptionLabel, useMeta } from '@/entities/catalog/model/use-meta';
import { needsUrgencyPayment } from '@/entities/request/lib/urgency-payment';
import { useMyRequest } from '@/entities/request/model/use-my-request';
import { useRequestResponses } from '@/entities/response/model/use-request-responses';
import { ResponseCard } from '@/entities/response/ui/response-card';
import { serviceTypeIcon } from '@/entities/request/lib/service-type-icon';
import { RequestStatusBadge, UrgencyBadge } from '@/entities/request/ui/request-badges';
import { AcceptResponseDialog } from '@/features/client-actions/ui/accept-response-dialog';
import { CancelRequestButton } from '@/features/client-actions/ui/cancel-request-button';
import { DisputeDialog } from '@/features/client-actions/ui/dispute-dialog';
import { PayUrgencyButton } from '@/features/client-actions/ui/pay-urgency-button';
import { serviceTypeFallbackLabels, urgencyPaymentStatusLabels } from '@/shared/config/labels';
import { routes } from '@/shared/config/routes';
import { getErrorStatus } from '@/shared/lib/errors';
import { formatCoordinates } from '@/shared/lib/geo';
import { formatDateTime, formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { SkeletonCard } from '@/shared/ui/skeleton-card';

const acceptAllowedStatuses = ['new', 'pending_payment', 'has_responses'];
const cancellableStatuses = ['new', 'pending_payment', 'has_responses'];
const disputeStatuses = ['accepted', 'in_progress', 'completed'];

export function ClientRequestDetail({ requestId }: { requestId: number }) {
  const requestQuery = useMyRequest(requestId);
  const responsesQuery = useRequestResponses(requestId, Number.isFinite(requestId));
  const { data: meta } = useMeta();

  const request = requestQuery.data;

  if (requestQuery.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-40" />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  const requestErrorStatus = getErrorStatus(requestQuery.error);
  if (requestQuery.isError && requestErrorStatus !== 404) {
    return (
      <ErrorState
        error={requestQuery.error}
        title="Не удалось загрузить заявку"
        onRetry={() => void requestQuery.refetch()}
      />
    );
  }

  if (!request) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="Заявка не найдена"
        description="Возможно, она удалена или принадлежит другому аккаунту."
        action={
          <Button asChild variant="outline">
            <Link to={routes.clientRequests}>К моим заявкам</Link>
          </Button>
        }
      />
    );
  }

  const Icon = serviceTypeIcon(request.service_type);
  const serviceLabel = resolveOptionLabel(
    meta?.service_types,
    request.service_type,
    serviceTypeFallbackLabels,
  );
  const responses = responsesQuery.data?.items ?? [];
  const canAccept = acceptAllowedStatuses.includes(request.status);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to={routes.clientRequests}>
          <ArrowLeft className="size-4" />
          Мои заявки
        </Link>
      </Button>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <div>
                <p className="text-lg font-semibold">
                  {serviceLabel} · заявка №{request.id}
                </p>
                <p className="text-xs text-muted-foreground">
                  Создана {formatDateTime(request.created_at)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <UrgencyBadge urgency={request.urgency} />
              <RequestStatusBadge status={request.status} />
            </div>
          </div>

          <div className="grid gap-3 rounded-lg border border-border/60 bg-surface/40 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Координаты</p>
              <p className="mt-1">{formatCoordinates(request.lat, request.lon)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Контакт</p>
              <p className="mt-1">
                {request.contact_name ?? '—'}
                {request.contact_phone ? ` · ${request.contact_phone}` : ''}
              </p>
              {request.contact_email ? (
                <p className="text-xs text-muted-foreground">{request.contact_email}</p>
              ) : null}
            </div>
            {request.urgency_amount_minor > 0 ? (
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Надбавка за срочность
                </p>
                <p className="mt-1 flex items-center gap-2">
                  {formatMoney(request.urgency_amount_minor)}
                  <Badge variant={request.payment_status === 'paid' ? 'success' : 'warning'}>
                    {urgencyPaymentStatusLabels[request.payment_status]}
                  </Badge>
                </p>
              </div>
            ) : null}
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Откликов
              </p>
              <p className="mt-1">{request.responses_count}</p>
            </div>
          </div>

          {request.comment ? (
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Комментарий</p>
              <p className="mt-1 text-sm text-foreground/90">{request.comment}</p>
            </div>
          ) : null}

          {request.moderation_reason ? (
            <div className="rounded-lg border border-destructive/25 bg-destructive/[0.06] px-3 py-2 text-sm text-destructive">
              Причина отклонения: {request.moderation_reason}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2 border-t border-border/60 pt-4">
            {needsUrgencyPayment(request) ? (
              <PayUrgencyButton requestId={request.id} priceMinor={request.urgency_amount_minor} />
            ) : null}
            {cancellableStatuses.includes(request.status) ? (
              <CancelRequestButton requestId={request.id} />
            ) : null}
            {disputeStatuses.includes(request.status) ? (
              <DisputeDialog requestId={request.id} />
            ) : null}
          </div>
        </Card>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Отклики исполнителей</h2>
            <Badge variant="secondary">{responses.length}</Badge>
          </div>

          {responsesQuery.isPending ? (
            <div className="space-y-3">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : responsesQuery.isError ? (
            <ErrorState
              error={responsesQuery.error}
              title="Не удалось загрузить отклики"
              onRetry={() => void responsesQuery.refetch()}
            />
          ) : responses.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Откликов пока нет"
              description="Как только исполнитель откликнется, здесь появится цена и сообщение."
            />
          ) : (
            responses.map((response) => (
              <ResponseCard
                key={response.id}
                response={response}
                actions={
                  response.status === 'pending' && canAccept ? (
                    <AcceptResponseDialog response={response} />
                  ) : undefined
                }
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
