import { CreditCard, Loader2 } from 'lucide-react';

import { usePayRequestUrgency } from '@/features/client-actions/model/use-pay-request-urgency';
import { getErrorMessage } from '@/shared/lib/errors';
import { formatMoney } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';

interface PayUrgencyButtonProps {
  requestId: number;
  priceMinor?: number;
}

export function PayUrgencyButton({ requestId, priceMinor }: PayUrgencyButtonProps) {
  const mutation = usePayRequestUrgency();

  return (
    <div className="space-y-1">
      <Button
        size="sm"
        onClick={() => mutation.mutate(requestId)}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <CreditCard className="size-4" />
        )}
        {priceMinor !== undefined
          ? `Оплатить срочность · ${formatMoney(priceMinor)}`
          : 'Оплатить срочность'}
      </Button>
      {mutation.isError ? (
        <p className="text-xs text-destructive">{getErrorMessage(mutation.error)}</p>
      ) : null}
    </div>
  );
}
