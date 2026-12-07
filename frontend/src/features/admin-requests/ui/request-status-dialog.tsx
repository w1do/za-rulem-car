import { RefreshCw } from 'lucide-react';
import { useState } from 'react';

import { useUpdateRequestStatus } from '@/features/admin-requests/model/use-admin-request-mutations';
import { requestStatusOptions, statusLabels } from '@/shared/config/labels';
import type { AdminRequest } from '@/shared/api/types/admin';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { FormField } from '@/shared/ui/form-field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { toast } from '@/shared/ui/use-toast';

export function RequestStatusDialog({ request }: { request: AdminRequest }) {
  const [status, setStatus] = useState(request.status);
  const mutation = useUpdateRequestStatus();

  return (
    <FormDialog
      trigger={
        <Button variant="ghost" size="icon" className="size-8" aria-label="Изменить статус" title="Изменить статус">
          <RefreshCw className="size-4" />
        </Button>
      }
      title={`Статус заявки №${request.id}`}
      description="Ручное изменение статуса. Используйте, если автоматический переход не сработал."
      submitLabel="Сохранить статус"
      onSubmit={async () => {
        if (status === request.status) {
          return true;
        }
        await mutation.mutateAsync({ requestId: request.id, status });
        toast({ variant: 'success', title: 'Статус обновлён' });
        return true;
      }}
    >
      <FormField label="Новый статус" htmlFor="admin-request-status" required>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger id="admin-request-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {requestStatusOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {statusLabels[option] ?? option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
    </FormDialog>
  );
}
