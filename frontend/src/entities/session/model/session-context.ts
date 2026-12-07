import { createContext } from 'react';

import type { AuthUser } from '@/shared/api/types/auth';

export interface SessionContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isExecutor: boolean;
  login: (accessToken: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

export const SessionContext = createContext<SessionContextValue | null>(null);
