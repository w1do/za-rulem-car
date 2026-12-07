import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAdminPartner, updateAdminPartner } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminPartnerPayload } from '@/shared/api/types/admin';

export function useSavePartner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ partnerId, payload }: { partnerId?: number; payload: AdminPartnerPayload }) =>
      partnerId === undefined ? createAdminPartner(payload) : updateAdminPartner(partnerId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminPartners });
      void queryClient.invalidateQueries({ queryKey: queryKeys.nearbyPartnersRoot });
    },
  });
}
