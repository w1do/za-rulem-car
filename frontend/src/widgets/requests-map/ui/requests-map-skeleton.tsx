import { Skeleton } from '@/shared/ui/skeleton';

export function RequestsMapSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={
        className ??
        'relative h-[420px] overflow-hidden rounded-xl border border-border/60 bg-surface/60 sm:h-[520px] lg:h-[620px]'
      }
    >
      <Skeleton className="absolute inset-0 rounded-none bg-surface/80" />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        Загружаем карту…
      </div>
    </div>
  );
}
