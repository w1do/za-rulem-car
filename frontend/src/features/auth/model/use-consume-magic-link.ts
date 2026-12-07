import { useMutation } from '@tanstack/react-query';

import { useSession } from '@/entities/session/model/use-session';
import { consumeMagicLink } from '@/entities/session/api/auth-api';
import type { AuthUser } from '@/shared/api/types/auth';

export function useConsumeMagicLink() {
  const { login } = useSession();

  return useMutation<AuthUser, Error, string>({
    mutationFn: async (token: string) => {
      const response = await consumeMagicLink(token);
      return login(response.access_token);
    },
  });
}
