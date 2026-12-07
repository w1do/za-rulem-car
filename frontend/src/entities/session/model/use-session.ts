import { useContext } from 'react';

import { SessionContext } from '@/entities/session/model/session-context';
import type { SessionContextValue } from '@/entities/session/model/session-context';

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return context;
}
