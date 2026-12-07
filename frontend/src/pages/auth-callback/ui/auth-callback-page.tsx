import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Loader2 } from 'lucide-react';

import { useConsumeMagicLink } from '@/features/auth/model/use-consume-magic-link';
import { resolveLandingRoute } from '@/features/auth/lib/resolve-landing-route';
import { MagicLinkError } from '@/features/auth/ui/magic-link-error';
import { getErrorMessage } from '@/shared/lib/errors';
import { Card } from '@/shared/ui/card';

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const consumeMutation = useConsumeMagicLink();
  const startedRef = useRef(false);
  const [error, setError] = useState<unknown>(null);
  const token = searchParams.get('token');

  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;

    if (!token) {
      setError(new Error('В ссылке нет токена. Запросите новую ссылку на вход.'));
      return;
    }

    consumeMutation
      .mutateAsync(token)
      .then((user) => {
        navigate(resolveLandingRoute(user), { replace: true });
      })
      .catch((consumeError: unknown) => {
        setError(consumeError);
      });
  }, [consumeMutation, navigate, token]);

  return (
    <div className="container flex min-h-[60vh] items-center justify-center py-12">
      <Card className="w-full max-w-md animate-scale-in p-8">
        {error ? (
          <MagicLinkError message={getErrorMessage(error)} />
        ) : (
          <div className="space-y-4 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
              <Loader2 className="size-7 animate-spin" />
            </span>
            <div className="space-y-1">
              <p className="text-lg font-semibold">Проверяем ссылку</p>
              <p className="text-sm text-muted-foreground">
                Одноразовый вход: ссылка срабатывает один раз и действует ограниченное время.
              </p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
