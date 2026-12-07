import { Loader2, MessageSquareWarning } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { useCreateRequestDispute } from '@/features/client-actions/model/use-create-request-dispute';
import { disputeReasonLabels, disputeReasonOptions } from '@/shared/config/labels';
import { getErrorMessage } from '@/shared/lib/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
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

export function DisputeDialog({ requestId }: { requestId: number }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(disputeReasonOptions[0] ?? 'other');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const mutation = useCreateRequestDispute();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (comment.trim().length < 10) {
      setError('Опишите ситуацию — не менее 10 символов');
      return;
    }
    setError(null);
    try {
      await mutation.mutateAsync({
        requestId,
        payload: { reason, comment: comment.trim() },
      });
      toast({
        variant: 'success',
        title: 'Спор открыт',
        description: 'Администратор рассмотрит обращение и свяжется с вами.',
      });
      setComment('');
      setOpen(false);
    } catch {
      setError(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <MessageSquareWarning className="size-4" />
          Открыть спор
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Открыть спор по заявке</DialogTitle>
          <DialogDescription>
            Опишите проблему — обращение попадёт в админку и будет рассмотрено.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <FormField label="Причина" htmlFor="dispute-reason" required>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger id="dispute-reason">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {disputeReasonOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {disputeReasonLabels[option] ?? option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField
            label="Комментарий"
            htmlFor="dispute-comment"
            required
            error={error ?? undefined}
          >
            <Textarea
              id="dispute-comment"
              value={comment}
              onChange={(event) => {
                setComment(event.target.value);
                setError(null);
              }}
              placeholder="Что произошло и какого решения вы ждёте"
              rows={4}
            />
          </FormField>

          {mutation.isError ? (
            <Alert
              tone="destructive"
              title="Не удалось открыть спор"
              description={getErrorMessage(mutation.error)}
            />
          ) : null}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Открыть спор
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
