import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAdminBanner, updateAdminBanner } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminBannerPayload, AdminBannerUpdate } from '@/shared/api/types/admin';

type SaveBannerVariables =
  | { bannerId: number; payload: AdminBannerUpdate }
  | { bannerId?: undefined; payload: AdminBannerPayload };

export function useSaveBanner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: SaveBannerVariables) =>
      variables.bannerId === undefined
        ? createAdminBanner(variables.payload)
        : updateAdminBanner(variables.bannerId, variables.payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminBanners });
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicBannersRoot });
    },
  });
}
