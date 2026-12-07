import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import type * as React from 'react';

import { cn } from '@/shared/lib/utils';

type AlertTone = 'info' | 'success' | 'warning' | 'destructive';

const toneStyles: Record<AlertTone, { wrapper: string; icon: typeof Info }> = {
  info: { wrapper: 'border-border/80 bg-surface/70 text-foreground', icon: Info },
  success: { wrapper: 'border-success/30 bg-success/[0.08] text-foreground', icon: CheckCircle2 },
  warning: { wrapper: 'border-warning/30 bg-warning/[0.08] text-foreground', icon: TriangleAlert },
  destructive: {
    wrapper: 'border-destructive/35 bg-destructive/[0.08] text-foreground',
    icon: AlertCircle,
  },
};

interface AlertProps {
  tone?: AlertTone;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function Alert({ tone = 'info', title, description, action, className }: AlertProps) {
  const styles = toneStyles[tone];
  const Icon = styles.icon;

  return (
    <div
      className={cn(
        'flex animate-fade-in flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between',
        styles.wrapper,
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="space-y-0.5">
          <p className="text-sm font-medium">{title}</p>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2 sm:pl-4">{action}</div> : null}
    </div>
  );
}
