import { Undo2 } from 'lucide-react';

import { useWithdrawExecutorResponse } from '@/features/executor-response/model/use-withdraw-executor-response';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';

export function WithdrawResponseButton({ responseId }: { responseId: number }) {
  const mutation = useWithdrawExecutorResponse();

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm">
          <Undo2 className="size-4" />
          Отозвать отклик
        </Button>
      }
      title="Отозвать отклик?"
      description="Клиент больше не увидит ваше предложение по этой заявке."
      confirmLabel="Отозвать"
      destructive
      onConfirm={async () => {
        await mutation.mutateAsync(responseId);
      }}
    />
  );
}
