import { ArrowLeft, Loader2, MailCheck, Send } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { useMagicLinkRequest } from '@/features/auth/model/use-magic-link-request';
import { getErrorMessage } from '@/shared/lib/errors';
import { isEmail } from '@/shared/lib/validation';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Alert } from '@/shared/ui/alert';

export function MagicLinkForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [ttlSeconds, setTtlSeconds] = useState(0);
  const mutation = useMagicLinkRequest();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!isEmail(normalizedEmail)) {
      setError('Введите корректный email');
      return;
    }
    setError(null);
    try {
      const response = await mutation.mutateAsync({ email: normalizedEmail });
      setTtlSeconds(response.ttl_seconds);
      setSentTo(normalizedEmail);
    } catch {
      setSentTo(null);
    }
  };

  if (sentTo) {
    return (
      <Card className="animate-scale-in space-y-5 p-6 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
          <MailCheck className="size-7" />
        </span>
        <div className="space-y-2">
          <p className="text-lg font-semibold">Проверьте почту</p>
          <p className="text-sm text-muted-foreground">
            Мы отправили ссылку для входа на <span className="text-foreground">{sentTo}</span>.
            Ссылка действует {Math.max(1, Math.round(ttlSeconds / 60))} мин и срабатывает один раз.
          </p>
        </div>
        {mutation.isError ? (
          <Alert
            tone="destructive"
            title="Не удалось отправить ссылку"
            description={getErrorMessage(mutation.error)}
          />
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSentTo(null);
              setError(null);
            }}
          >
            <ArrowLeft className="size-4" />
            Изменить email
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ email: sentTo })}
          >
            {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            Отправить ещё раз
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="animate-scale-in space-y-5 p-6">
      <div className="space-y-1">
        <p className="text-lg font-semibold">Вход в один клик</p>
        <p className="text-sm text-muted-foreground">
          Введите email — пришлём ссылку для входа. Пароль не нужен.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <FormField label="Email" htmlFor="magic-email" error={error ?? undefined} required>
          <Input
            id="magic-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
          />
        </FormField>

        {mutation.isError ? (
          <Alert
            tone="destructive"
            title="Не удалось отправить ссылку"
            description={getErrorMessage(mutation.error)}
          />
        ) : null}

        <Button type="submit" className="w-full" size="lg" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          Получить ссылку
        </Button>
      </form>

      <p className="text-center text-xs text-muted-foreground">
        Продолжая, вы соглашаетесь с правилами сервиса и обработкой персональных данных.
      </p>
    </Card>
  );
}
