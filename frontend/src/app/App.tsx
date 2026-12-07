import { SessionProvider } from '@/entities/session/model/session-provider';
import { AppRouter } from '@/app/routing/router';
import { QueryProvider } from '@/app/providers/query-provider';
import { Toaster } from '@/shared/ui/toaster';
import { TooltipProvider } from '@/shared/ui/tooltip';

export function App() {
  return (
    <QueryProvider>
      <SessionProvider>
        <TooltipProvider delayDuration={200}>
          <AppRouter />
          <Toaster />
        </TooltipProvider>
      </SessionProvider>
    </QueryProvider>
  );
}
