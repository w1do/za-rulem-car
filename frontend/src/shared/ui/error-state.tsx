import { AlertTriangle, RotateCcw } from 'lucide-react';

import { getErrorMessage } from '@/shared/lib/errors';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';

interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  error,
  title = 'Не удалось загрузить данные',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex animate-fade-in flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/[0.07] px-6 py-10 text-center',
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
        <AlertTriangle className="size-5" />
      </span>
      <div className="space-y-1">
        <p className="font-medium text-foreground">{title}</p>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">
          {getErrorMessage(error)}
        </p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw className="size-4" />
          Повторить
        </Button>
      ) : null}
    </div>
  );
}
