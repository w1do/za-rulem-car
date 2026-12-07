import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

import { formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import type { BillingPlan } from '@/shared/api/types/catalog';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';

const intervalLabels: Record<string, string> = {
  month: 'в месяц',
  year: 'в год',
  week: 'в неделю',
};

interface PlanCardProps {
  plan: BillingPlan;
  action?: ReactNode;
  highlighted?: boolean;
}

export function PlanCard({ plan, action, highlighted = false }: PlanCardProps) {
  return (
    <Card
      className={cn(
        'flex animate-slide-up flex-col gap-4 p-5 transition-all duration-200 hover:-translate-y-0.5',
        highlighted ? 'border-primary/50 shadow-glow' : 'hover:border-primary/30',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-base font-semibold">{plan.name}</p>
          {plan.description ? (
            <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
          ) : null}
        </div>
        {highlighted ? <Badge>Текущий</Badge> : null}
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold tracking-tight text-foreground">
          {formatMoney(plan.price_minor)}
        </span>
        <span className="text-sm text-muted-foreground">
          {intervalLabels[plan.interval] ?? plan.interval}
        </span>
      </div>

      {plan.features && plan.features.length > 0 ? (
        <ul className="space-y-2 text-sm text-muted-foreground">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-success" />
              {feature}
            </li>
          ))}
        </ul>
      ) : null}

      {action ? <div className="mt-auto pt-1">{action}</div> : null}
    </Card>
  );
}
