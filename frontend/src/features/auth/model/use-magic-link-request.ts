import { useMutation } from '@tanstack/react-query';

import { requestMagicLink } from '@/entities/session/api/auth-api';

export function useMagicLinkRequest() {
  return useMutation({
    mutationFn: requestMagicLink,
  });
}
