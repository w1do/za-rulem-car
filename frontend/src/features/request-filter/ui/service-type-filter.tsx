import type { PublicMetaOption } from '@/shared/api/types/catalog';
import { cn } from '@/shared/lib/utils';

interface ServiceTypeFilterProps {
  options: PublicMetaOption[];
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  allLabel?: string;
  className?: string;
}

export function ServiceTypeFilter({
  options,
  value,
  onChange,
  allLabel = 'Все заявки',
  className,
}: ServiceTypeFilterProps) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <button
        type="button"
        onClick={() => onChange(undefined)}
        className={cn(
          'whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
          value === undefined
            ? 'border-primary/50 bg-primary/15 text-primary'
            : 'border-border bg-surface/70 text-muted-foreground hover:border-primary/35 hover:text-foreground',
        )}
      >
        {allLabel}
      </button>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
            value === option.value
              ? 'border-primary/50 bg-primary/15 text-primary'
              : 'border-border bg-surface/70 text-muted-foreground hover:border-primary/35 hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
