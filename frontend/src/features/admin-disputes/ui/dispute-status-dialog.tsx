import { MessageSquare } from 'lucide-react';
import { useState } from 'react';

import { useUpdateDispute } from '@/features/admin-disputes/model/use-update-dispute';
import { disputeStatusLabels, disputeStatusOptions } from '@/shared/config/labels';
import type { AdminDispute } from '@/shared/api/types/admin';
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
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/use-toast';

export function DisputeStatusDialog({ dispute }: { dispute: AdminDispute }) {
  const [status, setStatus] = useState(dispute.status);
  const [resolution, setResolution] = useState(dispute.resolution ?? '');
  const [error, setError] = useState<string | null>(null);
  const mutation = useUpdateDispute();

  const requiresResolution = status === 'resolved' || status === 'rejected';

  const handleSubmit = async (): Promise<boolean> => {
    if (requiresResolution && resolution.trim().length < 5) {
      setError('Для решения по спору нужно описание');
      return false;
    }
    setError(null);
    await mutation.mutateAsync({
      disputeId: dispute.id,
      payload: { status, resolution: resolution.trim() },
    });
    toast({ variant: 'success', title: 'Спор обновлён' });
    return true;
  };

  return (
    <FormDialog
      trigger={
        <Button variant="outline" size="icon" className="size-8" aria-label="Обработать спор" title="Обработать спор">
          <MessageSquare className="size-4" />
        </Button>
      }
      title={`Спор №${dispute.id} по заявке №${dispute.request_id}`}
      description="Смена статуса и решение модератора сохраняются в истории обращения."
      submitLabel="Сохранить решение"
      onSubmit={handleSubmit}
    >
      <FormField label="Статус" htmlFor="dispute-status" required>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger id="dispute-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {disputeStatusOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {disputeStatusLabels[option] ?? option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      <FormField
        label="Решение"
        htmlFor="dispute-resolution"
        required={requiresResolution}
        error={error ?? undefined}
        hint={requiresResolution ? 'Обязательно при решении по спору' : 'Необязательно'}
      >
        <Textarea
          id="dispute-resolution"
          value={resolution}
          rows={4}
          placeholder="Решение и что сообщить сторонам"
          onChange={(event) => {
            setResolution(event.target.value);
            setError(null);
          }}
        />
      </FormField>
    </FormDialog>
  );
}
