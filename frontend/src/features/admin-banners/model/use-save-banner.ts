import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAdminBanner, updateAdminBanner } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminBannerPayload } from '@/shared/api/types/admin';

export function useSaveBanner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ bannerId, payload }: { bannerId?: number; payload: AdminBannerPayload }) =>
      bannerId === undefined ? createAdminBanner(payload) : updateAdminBanner(bannerId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminBanners });
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicBannersRoot });
    },
  });
}
