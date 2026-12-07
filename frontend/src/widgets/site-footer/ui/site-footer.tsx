import { Link } from 'react-router-dom';

import { routes } from '@/shared/config/routes';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border/60 bg-background/60">
      <div className="container grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2 lg:col-span-2">
          <p className="text-sm font-semibold">ZaRulem</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Маркетплейс заявок на доставку топлива и техпомощь по России. Клиентам — бесплатно,
            исполнителям — по подписке.
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Сервис
          </p>
          <div className="flex flex-col gap-1.5 text-sm">
            <Link to={routes.home} className="text-muted-foreground transition-colors hover:text-primary">
              Карта заявок
            </Link>
            <Link to={routes.auth} className="text-muted-foreground transition-colors hover:text-primary">
              Вход по email
            </Link>
            <Link
              to={routes.executorSubscription}
              className="text-muted-foreground transition-colors hover:text-primary"
            >
              Подписка исполнителя
            </Link>
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Поддержка
          </p>
          <p className="text-sm text-muted-foreground">
            Вопросы по заявкам и сотрудничеству — через кабинет проекта.
          </p>
          <p className="text-xs text-muted-foreground/70">
            © {new Date().getFullYear()} za-rulem.org
          </p>
        </div>
      </div>
    </footer>
  );
}
