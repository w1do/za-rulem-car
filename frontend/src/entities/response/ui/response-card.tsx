import { UserRound } from 'lucide-react';
import type { ReactNode } from 'react';

import { responseStatusLabels } from '@/shared/config/labels';
import { formatDateTime, formatMoney } from '@/shared/lib/format';
import type { RequestResponseItem } from '@/shared/api/types/requests';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';

interface ResponseCardProps {
  response: RequestResponseItem;
  actions?: ReactNode;
}

const statusTones: Record<string, 'default' | 'success' | 'destructive' | 'outline'> = {
  pending: 'default',
  accepted: 'success',
  rejected: 'destructive',
  withdrawn: 'outline',
};

export function ResponseCard({ response, actions }: ResponseCardProps) {
  return (
    <Card className="flex animate-slide-up flex-col gap-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-full border border-border bg-secondary text-muted-foreground">
            <UserRound className="size-4" />
          </span>
          <div>
            <p className="text-sm font-medium">{response.executor_company_name}</p>
            <p className="text-xs text-muted-foreground">{formatDateTime(response.created_at)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold text-primary">
            {formatMoney(response.price_minor)}
          </span>
          <Badge variant={statusTones[response.status] ?? 'secondary'}>
            {responseStatusLabels[response.status] ?? response.status}
          </Badge>
        </div>
      </div>

      {response.message ? (
        <p className="rounded-lg bg-surface/50 px-3 py-2 text-sm text-foreground/90">
          {response.message}
        </p>
      ) : null}

      {actions ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border/50 pt-3">
          {actions}
        </div>
      ) : null}
    </Card>
  );
}
