import { Ban } from 'lucide-react';

import { useCancelRequest } from '@/features/client-actions/model/use-cancel-request';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';

export function CancelRequestButton({ requestId }: { requestId: number }) {
  const mutation = useCancelRequest();

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm">
          <Ban className="size-4" />
          Отменить заявку
        </Button>
      }
      title="Отменить заявку?"
      description="Заявка исчезнет с карты, а исполнители больше не смогут откликнуться."
      confirmLabel="Отменить заявку"
      cancelLabel="Оставить"
      destructive
      onConfirm={async () => {
        await mutation.mutateAsync(requestId);
      }}
    />
  );
}
