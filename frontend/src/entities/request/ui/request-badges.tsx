import { Flame } from 'lucide-react';

import { Badge } from '@/shared/ui/badge';
import { statusLabels, statusTones, urgencyFallbackLabels } from '@/shared/config/labels';

export function RequestStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={statusTones[status] ?? 'secondary'}>{statusLabels[status] ?? status}</Badge>
  );
}

export function UrgencyBadge({ urgency }: { urgency: string }) {
  const isElevated = urgency === 'urgent' || urgency === 'critical';
  const label = urgencyFallbackLabels[urgency] ?? urgency;

  return (
    <Badge variant={urgency === 'critical' ? 'destructive' : isElevated ? 'warning' : 'outline'}>
      {isElevated ? <Flame className="size-3" /> : null}
      {label}
    </Badge>
  );
}