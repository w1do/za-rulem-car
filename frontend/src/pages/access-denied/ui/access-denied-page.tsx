import { ArrowLeft, Fuel, LogOut, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { useSession } from '@/entities/session/model/use-session';
import { routes } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';

export function AccessDeniedPage() {
  const { logout } = useSession();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(routes.auth);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md animate-scale-in space-y-5 p-8 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </span>
        <div className="space-y-1">
          <p className="text-xl font-semibold">Нет доступа</p>
          <p className="text-sm text-muted-foreground">
            Этот раздел доступен только администраторам. Если у вас должна быть роль
            администратора, войдите под другим аккаунтом.
          </p>
        </div>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <Button asChild variant="outline">
            <Link to={routes.home}>
              <ArrowLeft className="size-4" />
              На главную
            </Link>
          </Button>
          <Button onClick={() => void handleLogout()}>
            <LogOut className="size-4" />
            Войти другим аккаунтом
          </Button>
        </div>
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Fuel className="size-3.5 text-primary" />
          ZaRulem · маркетплейс топлива и техпомощи
        </p>
      </Card>
    </div>
  );
}
