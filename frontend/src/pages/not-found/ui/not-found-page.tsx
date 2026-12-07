import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

import { routes } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';

export function NotFoundPage() {
  return (
    <div className="container flex min-h-[65vh] items-center justify-center py-12">
      <Card className="w-full max-w-md animate-scale-in space-y-5 p-8 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
          <Compass className="size-7" />
        </span>
        <div className="space-y-1">
          <p className="text-4xl font-semibold tracking-tight text-gradient">404</p>
          <p className="text-lg font-semibold">Страница не найдена</p>
          <p className="text-sm text-muted-foreground">
            Возможно, ссылка устарела или адрес введён неверно.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to={routes.home}>
            <ArrowLeft className="size-4" />
            На карту заявок
          </Link>
        </Button>
      </Card>
    </div>
  );
}
