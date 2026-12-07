import { ClipboardList, ListFilter, UserRound, Wallet } from 'lucide-react';
import { Outlet } from 'react-router-dom';

import { PublicHeader } from '@/widgets/public-header/ui/public-header';
import { SiteFooter } from '@/widgets/site-footer/ui/site-footer';
import { routes } from '@/shared/config/routes';
import { AppNavLink } from '@/shared/ui/app-nav-link';

export function CabinetShell() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="container flex-1 space-y-6 py-8">
        <nav className="glass no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl p-1.5">
          <AppNavLink to={routes.clientRequests} icon={ClipboardList}>
            Мои заявки
          </AppNavLink>
          <AppNavLink to={routes.executorRequests} icon={ListFilter}>
            Лента заявок
          </AppNavLink>
          <AppNavLink to={routes.executorProfile} icon={UserRound}>
            Профиль и верификация
          </AppNavLink>
          <AppNavLink to={routes.executorSubscription} icon={Wallet}>
            Подписка
          </AppNavLink>
        </nav>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
