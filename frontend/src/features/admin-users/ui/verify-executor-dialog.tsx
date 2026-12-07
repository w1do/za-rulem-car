import { BadgeCheck } from 'lucide-react';
import { useState } from 'react';

import { useVerifyExecutor } from '@/features/admin-users/model/use-admin-user-mutations';
import { cn } from '@/shared/lib/utils';
import type { AdminUser } from '@/shared/api/types/admin';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { FormField } from '@/shared/ui/form-field';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/use-toast';

export function VerifyExecutorDialog({ user }: { user: AdminUser }) {
  const [approved, setApproved] = useState(true);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const mutation = useVerifyExecutor();

  return (
    <FormDialog
      trigger={
        <Button variant="outline" size="icon" className="size-8" aria-label="Верификация" title="Верификация">
          <BadgeCheck className="size-4" />
        </Button>
      }
      title={`Верификация исполнителя ${user.email}`}
      description="Подтверждение открывает исполнителю доступ к полным данным заявок. Отклонение требует причины."
      submitLabel="Подтвердить решение"
      onSubmit={async () => {
        if (!approved && reason.trim().length < 5) {
          setReasonError('Укажите причину отклонения');
          return false;
        }
        setReasonError(null);
        await mutation.mutateAsync({
          userId: user.id,
          payload: { approved, reason: reason.trim() || undefined },
        });
        toast({
          variant: 'success',
          title: approved ? 'Исполнитель подтверждён' : 'Верификация отклонена',
        });
        return true;
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setApproved(true)}
          className={cn(
            'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
            approved
              ? 'border-success/50 bg-success/15 text-success'
              : 'border-border bg-surface/60 text-muted-foreground hover:text-foreground',
          )}
        >
          Подтвердить
        </button>
        <button
          type="button"
          onClick={() => setApproved(false)}
          className={cn(
            'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
            !approved
              ? 'border-destructive/50 bg-destructive/15 text-destructive'
              : 'border-border bg-surface/60 text-muted-foreground hover:text-foreground',
          )}
        >
          Отклонить
        </button>
      </div>

      <FormField
        label="Причина"
        htmlFor="verify-reason"
        required={!approved}
        hint={approved ? 'Необязательно' : 'Увидит исполнитель'}
        error={reasonError ?? undefined}
      >
        <Textarea
          id="verify-reason"
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            setReasonError(null);
          }}
          placeholder="Например: документы не читаются"
          rows={3}
        />
      </FormField>
    </FormDialog>
  );
}
