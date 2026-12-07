import { Lock, MapPin, MessageSquare, Phone, User } from 'lucide-react';
import type { ReactNode } from 'react';

import { resolveOptionLabel, useMeta } from '@/entities/catalog/model/use-meta';
import { serviceTypeIcon } from '@/entities/request/lib/service-type-icon';
import { RequestStatusBadge, UrgencyBadge } from '@/entities/request/ui/request-badges';
import { serviceTypeFallbackLabels } from '@/shared/config/labels';
import { formatCoordinates } from '@/shared/lib/geo';
import { formatShortDateTime, pluralizeRu } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import type { ExecutorRequestItem, PublicRequestItem } from '@/shared/api/types/requests';
import { Card } from '@/shared/ui/card';

type RequestCardProps = {
  request: PublicRequestItem | ExecutorRequestItem;
  actions?: ReactNode;
  className?: string;
};

function hasHiddenContacts(request: RequestCardProps['request']): request is ExecutorRequestItem {
  return 'contact_name' in request;
}

export function RequestCard({ request, actions, className }: RequestCardProps) {
  const { data: meta } = useMeta();
  const Icon = serviceTypeIcon(request.service_type);
  const serviceLabel = resolveOptionLabel(
    meta?.service_types,
    request.service_type,
    serviceTypeFallbackLabels,
  );
  const isMasked = hasHiddenContacts(request) && request.is_masked;
  const contactName = hasHiddenContacts(request) ? request.contact_name : undefined;
  const contactPhone = hasHiddenContacts(request) ? request.contact_phone : undefined;
  const comment = hasHiddenContacts(request) ? request.comment : undefined;

  return (
    <Card
      className={cn(
        'group flex animate-fade-in flex-col gap-3 p-4 transition-all duration-200 hover:border-primary/40 hover:shadow-glow',
        className,
      )}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{serviceLabel}</p>
            <p className="text-xs text-muted-foreground">
              {formatShortDateTime(request.created_at)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5 sm:justify-end">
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
      </div>

      {comment ? <p className="line-clamp-2 text-sm text-muted-foreground">{comment}</p> : null}

      {hasHiddenContacts(request) ? (
        isMasked ? (
          <div className="flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/[0.06] px-3 py-2 text-xs text-muted-foreground">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-warning" />
            Контакты и точная точка скрыты. Оформите подписку и подтвердите профиль, чтобы видеть
            полные данные заявки.
          </div>
        ) : contactName || contactPhone ? (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/90">
            {contactName ? (
              <span className="inline-flex items-center gap-1">
                <User className="size-3.5 text-muted-foreground" />
                {contactName}
              </span>
            ) : null}
            {contactPhone ? (
              <a
                href={`tel:${contactPhone}`}
                className="inline-flex items-center gap-1 text-primary transition-colors hover:text-accent"
              >
                <Phone className="size-3.5" />
                {contactPhone}
              </a>
            ) : null}
          </div>
        ) : null
      ) : null}

      {actions ? (
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border/50 pt-3">
          {actions}
        </div>
      ) : null}
    </Card>
  );
}
