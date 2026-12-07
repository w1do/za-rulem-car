import { useQuery } from '@tanstack/react-query';

import { fetchPublicMeta } from '@/entities/catalog/api/catalog-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { PublicMetaOption } from '@/shared/api/types/catalog';

export function useMeta() {
  return useQuery({
    queryKey: queryKeys.meta,
    queryFn: fetchPublicMeta,
    staleTime: 10 * 60_000,
  });
}

export function resolveOptionLabel(
  options: PublicMetaOption[] | undefined,
  value: string,
  fallback: Record<string, string>,
): string {
  const option = options?.find((item) => item.value === value);
  return option?.label ?? fallback[value] ?? value;
}
