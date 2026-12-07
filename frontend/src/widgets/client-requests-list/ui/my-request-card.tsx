import { ArrowRight, Clock, CreditCard, MapPin, MessageSquare, Phone, User } from 'lucide-react';
import { Link } from 'react-router-dom';

import { resolveOptionLabel, useMeta } from '@/entities/catalog/model/use-meta';
import { needsUrgencyPayment } from '@/entities/request/lib/urgency-payment';
import { serviceTypeIcon } from '@/entities/request/lib/service-type-icon';
import { RequestStatusBadge, UrgencyBadge } from '@/entities/request/ui/request-badges';
import { CancelRequestButton } from '@/features/client-actions/ui/cancel-request-button';
import { DisputeDialog } from '@/features/client-actions/ui/dispute-dialog';
import { PayUrgencyButton } from '@/features/client-actions/ui/pay-urgency-button';
import { serviceTypeFallbackLabels } from '@/shared/config/labels';
import { routes } from '@/shared/config/routes';
import { formatCoordinates } from '@/shared/lib/geo';
import { formatMoney, formatShortDateTime, pluralizeRu } from '@/shared/lib/format';
import type { MyRequest } from '@/shared/api/types/requests';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';

const cancellableStatuses = ['new', 'pending_payment', 'has_responses'];
const disputeStatuses = ['accepted', 'in_progress', 'completed'];

export function MyRequestCard({ request }: { request: MyRequest }) {
  const { data: meta } = useMeta();
  const Icon = serviceTypeIcon(request.service_type);
  const serviceLabel = resolveOptionLabel(
    meta?.service_types,
    request.service_type,
    serviceTypeFallbackLabels,
  );

  return (
    <Card className="flex animate-fade-in flex-col gap-3 p-4 transition-colors duration-200 hover:border-primary/30">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{serviceLabel}</p>
            <p className="text-xs text-muted-foreground">
              №{request.id} · {formatShortDateTime(request.created_at)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <UrgencyBadge urgency={request.urgency} />
          <RequestStatusBadge status={request.status} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <MapPin className="size-3.5" />
          {formatCoordinates(request.lat, request.lon)}
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="size-3.5" />
          {request.responses_count}{' '}
          {pluralizeRu(request.responses_count, ['отклик', 'отклика', 'откликов'])}
        </span>
        {request.contact_phone ? (
          <span className="inline-flex items-center gap-1">
            <Phone className="size-3.5" />
            {request.contact_phone}
          </span>
        ) : null}
        {request.contact_name ? (
          <span className="inline-flex items-center gap-1">
            <User className="size-3.5" />
            {request.contact_name}
          </span>
        ) : null}
      </div>

      {request.comment ? (
        <p className="line-clamp-2 text-sm text-muted-foreground">{request.comment}</p>
      ) : null}

      {request.moderation_reason ? (
        <div className="rounded-lg border border-destructive/25 bg-destructive/[0.06] px-3 py-2 text-xs text-destructive">
          Причина отклонения: {request.moderation_reason}
        </div>
      ) : null}

      {request.urgency_price_minor !== undefined && request.urgency_price_minor > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <CreditCard className="size-3.5" />
          Срочность: {formatMoney(request.urgency_price_minor)}
          {needsUrgencyPayment(request) ? (
            <Badge variant="warning">Ожидает оплаты</Badge>
          ) : (
            <Badge variant="success">Оплачена</Badge>
          )}
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border/50 pt-3">
        <Button variant="outline" size="sm" asChild>
          <Link to={routes.clientRequest(request.id)}>
            Отклики
            <Badge variant="secondary" className="ml-1">
              {request.responses_count}
            </Badge>
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
        {needsUrgencyPayment(request) ? (
          <PayUrgencyButton requestId={request.id} priceMinor={request.urgency_price_minor} />
        ) : null}
        {cancellableStatuses.includes(request.status) ? (
          <CancelRequestButton requestId={request.id} />
        ) : null}
        {disputeStatuses.includes(request.status) ? (
          <DisputeDialog requestId={request.id} />
        ) : null}
        <span className="ml-auto hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
          <Clock className="size-3.5" />
          {formatShortDateTime(request.updated_at ?? request.created_at)}
        </span>
      </div>
    </Card>
  );
}
