import { Gavel } from 'lucide-react';
import { useState } from 'react';

import { useModerateRequest } from '@/features/admin-requests/model/use-admin-request-mutations';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { FormField } from '@/shared/ui/form-field';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/use-toast';
import type { AdminRequest } from '@/shared/api/types/admin';
import { cn } from '@/shared/lib/utils';

export function ModerateRequestDialog({ request }: { request: AdminRequest }) {
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const mutation = useModerateRequest();

  return (
    <FormDialog
      trigger={
        <Button variant="outline" size="icon" className="size-8" aria-label="Модерация" title="Модерация">
          <Gavel className="size-4" />
        </Button>
      }
      title={`Модерация заявки №${request.id}`}
      description="Решение скрывает или публикует заявку на карте. Для отклонения укажите причину — её увидит автор."
      submitLabel="Применить решение"
      onSubmit={async () => {
        if (decision === 'reject' && reason.trim().length < 5) {
          setReasonError('Укажите причину отклонения');
          return false;
        }
        setReasonError(null);
        await mutation.mutateAsync({
          requestId: request.id,
          payload: { decision, reason: reason.trim() || undefined },
        });
        toast({
          variant: 'success',
          title: decision === 'approve' ? 'Заявка опубликована' : 'Заявка отклонена',
          description:
            decision === 'approve'
              ? 'Заявка снова видна на карте.'
              : 'Автор получит уведомление с причиной.',
        });
        return true;
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setDecision('approve')}
          className={cn(
            'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
            decision === 'approve'
              ? 'border-primary/50 bg-primary/15 text-primary'
              : 'border-border bg-surface/60 text-muted-foreground hover:text-foreground',
          )}
        >
          Опубликовать
        </button>
        <button
          type="button"
          onClick={() => setDecision('reject')}
          className={cn(
            'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
            decision === 'reject'
              ? 'border-destructive/50 bg-destructive/15 text-destructive'
              : 'border-border bg-surface/60 text-muted-foreground hover:text-foreground',
          )}
        >
          Отклонить
        </button>
      </div>

      <FormField
        label="Причина"
        htmlFor="moderation-reason"
        error={reasonError ?? undefined}
        required={decision === 'reject'}
        hint={decision === 'approve' ? 'Необязательно' : 'Увидит автор заявки'}
      >
        <Textarea
          id="moderation-reason"
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            setReasonError(null);
          }}
          placeholder="Например: дубликат заявки или некорректный контакт"
          rows={3}
        />
      </FormField>
    </FormDialog>
  );
}
