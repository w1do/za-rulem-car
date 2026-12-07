import type { LucideIcon } from 'lucide-react';

import { cn } from '@/shared/lib/utils';

type MetricTone = 'primary' | 'success' | 'warning' | 'destructive' | 'muted';

const toneStyles: Record<MetricTone, { icon: string; value: string }> = {
  primary: { icon: 'border-primary/30 bg-primary/10 text-primary', value: 'text-foreground' },
  success: { icon: 'border-success/30 bg-success/10 text-success', value: 'text-foreground' },
  warning: { icon: 'border-warning/30 bg-warning/10 text-warning', value: 'text-foreground' },
  destructive: {
    icon: 'border-destructive/30 bg-destructive/10 text-destructive',
    value: 'text-foreground',
  },
  muted: { icon: 'border-border bg-secondary text-muted-foreground', value: 'text-foreground' },
};

interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: MetricTone;
  className?: string;
}

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
  className,
}: MetricCardProps) {
  const styles = toneStyles[tone];

  return (
    <div
      className={cn(
        'glass group flex animate-slide-up items-start gap-4 rounded-xl p-5 transition-transform duration-200 hover:-translate-y-0.5',
        className,
      )}
    >
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200',
          styles.icon,
        )}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className={cn('text-2xl font-semibold tracking-tight', styles.value)}>{value}</p>
        {hint ? <p className="truncate text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  );
}
