import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAdminPartner, updateAdminPartner } from '@/entities/admin/api/admin-api';
import { queryKeys } from '@/shared/api/query-keys';
import type { AdminPartnerPayload, AdminPartnerUpdate } from '@/shared/api/types/admin';

type SavePartnerVariables =
  | { partnerId: number; payload: AdminPartnerUpdate }
  | { partnerId?: undefined; payload: AdminPartnerPayload };

export function useSavePartner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: SavePartnerVariables) =>
      variables.partnerId === undefined
        ? createAdminPartner(variables.payload)
        : updateAdminPartner(variables.partnerId, variables.payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminPartners });
      void queryClient.invalidateQueries({ queryKey: queryKeys.nearbyPartnersRoot });
    },
  });
}
