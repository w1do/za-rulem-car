import { Check } from 'lucide-react';

import { useAcceptResponse } from '@/features/client-actions/model/use-accept-response';
import { formatMoney } from '@/shared/lib/format';
import type { RequestResponseItem } from '@/shared/api/types/requests';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';

export function AcceptResponseDialog({
  response,
  disabled = false,
}: {
  response: RequestResponseItem;
  disabled?: boolean;
}) {
  const mutation = useAcceptResponse();

  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" disabled={disabled}>
          <Check className="size-4" />
          Выбрать
        </Button>
      }
      title="Выбрать исполнителя?"
      description={`После подтверждения выбран ${response.executor_company_name}, остальные отклики будут закрыты. Стоимость — ${formatMoney(response.price_minor)}.`}
      confirmLabel="Подтвердить выбор"
      onConfirm={async () => {
        await mutation.mutateAsync(response.id);
      }}
    />
  );
}
