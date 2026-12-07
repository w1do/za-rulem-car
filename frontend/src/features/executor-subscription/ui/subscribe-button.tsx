import { CreditCard, Loader2 } from 'lucide-react';

import { useSubscriptionCheckout } from '@/features/executor-subscription/model/use-subscription-checkout';
import { getErrorMessage } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';

interface SubscribeButtonProps {
  planCode: string;
  label?: string;
  disabled?: boolean;
}

export function SubscribeButton({ planCode, label = 'Подключить', disabled }: SubscribeButtonProps) {
  const mutation = useSubscriptionCheckout();

  return (
    <div className="space-y-1">
      <Button
        className="w-full"
        disabled={disabled ?? mutation.isPending}
        onClick={() => mutation.mutate(planCode)}
      >
        {mutation.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <CreditCard className="size-4" />
        )}
        {label}
      </Button>
      {mutation.isError ? (
        <p className="text-xs text-destructive">{getErrorMessage(mutation.error)}</p>
      ) : null}
    </div>
  );
}
