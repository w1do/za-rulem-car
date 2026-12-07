import {
  Building2,
  ClipboardList,
  CreditCard,
  Fuel,
  Image,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  Percent,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link, Outlet, useNavigate } from 'react-router-dom';

import { useSession } from '@/entities/session/model/use-session';
import { routes } from '@/shared/config/routes';
import { AppNavLink } from '@/shared/ui/app-nav-link';
import { Button } from '@/shared/ui/button';

interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const adminNavItems: AdminNavItem[] = [
  { to: routes.adminDashboard, label: 'Обзор', icon: LayoutDashboard, end: true },
  { to: routes.adminRequests, label: 'Заявки', icon: ClipboardList },
  { to: routes.adminUsers, label: 'Пользователи', icon: Users },
  { to: routes.adminPlans, label: 'Тарифы и планы', icon: CreditCard },
  { to: routes.adminUrgencyRules, label: 'Надбавка за срочность', icon: Percent },
  { to: routes.adminPartners, label: 'Партнёры', icon: Building2 },
  { to: routes.adminBanners, label: 'Баннеры', icon: Image },
  { to: routes.adminDisputes, label: 'Споры', icon: MessageSquareWarning },
];

export function AdminShell() {
  const { user, logout } = useSession();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(routes.home);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="flex h-16 items-center justify-between gap-4 px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <Link to={routes.adminDashboard} className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-accent-gradient shadow-glow">
                <Fuel className="size-5 text-primary-foreground" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-sm font-semibold tracking-tight">ZaRulem</span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  админка
                </span>
              </span>
            </Link>
            <span className="hidden text-xs text-muted-foreground sm:inline">панель управления</span>
          </div>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to={routes.home}>На сайт</Link>
            </Button>
            <span className="hidden max-w-[200px] truncate text-xs text-muted-foreground md:block">
              {user?.email}
            </span>
            <Button variant="outline" size="sm" onClick={() => void handleLogout()}>
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Выйти</span>
            </Button>
          </div>
        </div>

        <nav className="no-scrollbar flex gap-1 overflow-x-auto border-t border-border/40 px-4 py-2 lg:hidden">
          {adminNavItems.map((item) => (
            <AppNavLink key={item.to} to={item.to} end={item.end} className="whitespace-nowrap">
              {item.label}
            </AppNavLink>
          ))}
        </nav>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 flex-col gap-1 border-r border-border/60 bg-surface/30 p-4 lg:flex">
          <p className="px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Управление
          </p>
          {adminNavItems.map((item) => (
            <AppNavLink key={item.to} to={item.to} end={item.end} variant="sidebar" icon={item.icon}>
              {item.label}
            </AppNavLink>
          ))}
          <div className="mt-auto rounded-lg border border-border/60 bg-card/50 p-3 text-xs text-muted-foreground">
            Горячие заявки и споры требуют внимания каждый день. Проверяйте разделы утром и вечером.
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 lg:px-8">
          <div className="mx-auto max-w-[1400px] animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
