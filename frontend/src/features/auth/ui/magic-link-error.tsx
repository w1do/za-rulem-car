import { Link } from 'react-router-dom';

import { MailQuestion } from 'lucide-react';

import { routes } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';

export function MagicLinkError({ message }: { message: string }) {
  return (
    <div className="space-y-4 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
        <MailQuestion className="size-7" />
      </span>
      <div className="space-y-1">
        <p className="text-lg font-semibold">Ссылка не сработала</p>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      <Button asChild>
        <Link to={routes.auth}>Запросить новую ссылку</Link>
      </Button>
    </div>
  );
}
