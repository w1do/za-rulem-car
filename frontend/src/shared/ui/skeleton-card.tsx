import { Skeleton } from '@/shared/ui/skeleton';
import { cn } from '@/shared/lib/utils';

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn('glass space-y-3 rounded-xl p-4', className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-10 rounded-xl" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
}
