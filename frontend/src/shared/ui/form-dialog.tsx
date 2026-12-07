import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

import { getErrorMessage } from '@/shared/lib/errors';
import { cn } from '@/shared/lib/utils';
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

interface FormDialogProps {
  trigger: ReactNode;
  title: string;
  description?: string;
  submitLabel: string;
  onSubmit: () => Promise<boolean>;
  children: ReactNode;
  contentClassName?: string;
}

export function FormDialog({
  trigger,
  title,
  description,
  submitLabel,
  onSubmit,
  children,
  contentClassName,
}: FormDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setError(null);
    }
    setOpen(nextOpen);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsPending(true);
    try {
      const shouldClose = await onSubmit();
      if (shouldClose) {
        setOpen(false);
      }
    } catch (submitError) {
      setError(submitError);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={cn('flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0', contentClassName)}>
        <DialogHeader className="shrink-0 px-6 pb-2 pt-6">
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>

        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-2">
            {children}

            {error ? (
              <Alert
                tone="destructive"
                title="Действие не выполнено"
                description={getErrorMessage(error)}
              />
            ) : null}
          </div>

          <DialogFooter className="shrink-0 border-t border-border/60 bg-popover/95 px-6 py-4">
            <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
