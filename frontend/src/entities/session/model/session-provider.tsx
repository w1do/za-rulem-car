import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';

import { SessionContext } from '@/entities/session/model/session-context';
import type { SessionContextValue } from '@/entities/session/model/session-context';
import { fetchSessionUser, logoutSession } from '@/entities/session/api/auth-api';
import { setAccessToken } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/query-keys';

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const sessionQuery = useQuery({
    queryKey: queryKeys.session,
    queryFn: fetchSessionUser,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const login = useCallback(
    async (accessToken: string) => {
      setAccessToken(accessToken);
      try {
        const user = await fetchSessionUser();
        queryClient.setQueryData(queryKeys.session, user);
        return user;
      } catch (error) {
        setAccessToken(null);
        throw error;
      }
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await logoutSession();
    } catch {
      setAccessToken(null);
    } finally {
      setAccessToken(null);
      queryClient.clear();
      queryClient.setQueryData(queryKeys.session, null);
    }
  }, [queryClient]);

  const value = useMemo<SessionContextValue>(() => {
    const user = sessionQuery.data ?? null;
    return {
      user,
      isLoading: sessionQuery.isPending,
      isAuthenticated: user !== null,
      isAdmin: user?.roles.includes('admin') ?? false,
      isExecutor: user?.roles.includes('executor') ?? false,
      login,
      logout,
    };
  }, [login, logout, sessionQuery.data, sessionQuery.isPending]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
