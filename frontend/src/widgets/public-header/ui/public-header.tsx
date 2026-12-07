import { Fuel, LogIn, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { useSession } from '@/entities/session/model/use-session';
import { routes } from '@/shared/config/routes';
import { AppNavLink } from '@/shared/ui/app-nav-link';
import { Button } from '@/shared/ui/button';

export function PublicHeader() {
  const { user, isAuthenticated, isAdmin, logout } = useSession();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(routes.home);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link to={routes.home} className="group flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-accent-gradient shadow-glow transition-transform duration-200 group-hover:scale-105">
            <Fuel className="size-5 text-primary-foreground" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-base font-semibold tracking-tight">ZaRulem</span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              топливо · техпомощь
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <AppNavLink to={routes.home} end>
            Карта заявок
          </AppNavLink>
          {isAuthenticated ? (
            <>
              <AppNavLink to={routes.clientRequests}>Мои заявки</AppNavLink>
              <AppNavLink to={routes.executorRequests}>Лента исполнителя</AppNavLink>
              <AppNavLink to={routes.executorSubscription}>Подписка</AppNavLink>
            </>
          ) : null}
          {isAdmin ? <AppNavLink to={routes.adminDashboard}>Админка</AppNavLink> : null}
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <span className="hidden max-w-[180px] truncate text-xs text-muted-foreground lg:block">
                {user?.email}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleLogout()}
                aria-label="Выйти из аккаунта"
              >
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Выйти</span>
              </Button>
            </>
          ) : (
            <Button asChild size="sm">
              <Link to={routes.auth}>
                <LogIn className="size-4" />
                Войти
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="no-scrollbar overflow-x-auto border-t border-border/40 px-4 py-2 md:hidden">
        <div className="flex w-max gap-1">
          <AppNavLink to={routes.home} end>
            Карта
          </AppNavLink>
          {isAuthenticated ? (
            <>
              <AppNavLink to={routes.clientRequests}>Заявки</AppNavLink>
              <AppNavLink to={routes.executorRequests}>Лента</AppNavLink>
              <AppNavLink to={routes.executorProfile}>Профиль</AppNavLink>
            </>
          ) : null}
          {isAdmin ? <AppNavLink to={routes.adminDashboard}>Админка</AppNavLink> : null}
        </div>
      </div>
    </header>
  );
}
