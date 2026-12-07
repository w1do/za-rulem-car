import { Loader2, Send } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { useCreateExecutorResponse } from '@/features/executor-response/model/use-create-executor-response';
import { getErrorMessage, getErrorStatus } from '@/shared/lib/errors';
import { parseMoneyToMinor } from '@/shared/lib/format';
import type { ExecutorRequestItem } from '@/shared/api/types/requests';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { BadgeCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/use-toast';
import { routes } from '@/shared/config/routes';
import { Link } from 'react-router-dom';

export function RespondDialog({ request }: { request: ExecutorRequestItem }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [price, setPrice] = useState('');
  const [errors, setErrors] = useState<{ message?: string; price?: string }>({});
  const mutation = useCreateExecutorResponse();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: { message?: string; price?: string } = {};
    if (message.trim().length < 10) {
      nextErrors.message = 'Опишите, чем поможете — не менее 10 символов';
    }
    const priceMinor = parseMoneyToMinor(price);
    if (priceMinor === null || priceMinor <= 0) {
      nextErrors.price = 'Укажите стоимость в рублях';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || priceMinor === null) {
      return;
    }
    try {
      await mutation.mutateAsync({
        requestId: request.id,
        payload: { message: message.trim(), price_minor: priceMinor },
      });
      toast({
        variant: 'success',
        title: 'Отклик отправлен',
        description: 'Клиент увидит вашу цену и сообщение и сможет выбрать исполнителя.',
      });
      setMessage('');
      setPrice('');
      setOpen(false);
    } catch {
      setErrors({});
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Send className="size-4" />
          Откликнуться
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Отклик на заявку</DialogTitle>
          <DialogDescription>
            Укажите цену и коротко опишите, как выполните заявку. Клиент увидит контакт после
            выбора исполнителя.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <FormField
            label="Стоимость, ₽"
            htmlFor="response-price"
            required
            error={errors.price}
            hint="Итоговая цена для клиента"
          >
            <Input
              id="response-price"
              inputMode="decimal"
              placeholder="2500"
              value={price}
              onChange={(event) => {
                setPrice(event.target.value);
                setErrors((current) => ({ ...current, price: undefined }));
              }}
            />
          </FormField>

          <FormField
            label="Сообщение"
            htmlFor="response-message"
            required
            error={errors.message}
            hint="Например: привезу 20 л АИ-95 в течение часа"
          >
            <Textarea
              id="response-message"
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                setErrors((current) => ({ ...current, message: undefined }));
              }}
              rows={4}
            />
          </FormField>

          {mutation.isError ? (
            getErrorStatus(mutation.error) === 402 ? (
              <Alert
                tone="warning"
                title="Нужна подписка"
                description="Отклики доступны исполнителям с активной подпиской."
                action={
                  <Button asChild size="sm">
                    <Link to={routes.executorSubscription}>Выбрать тариф</Link>
                  </Button>
                }
              />
            ) : getErrorStatus(mutation.error) === 403 ? (
              <Alert
                tone="warning"
                title="Нужна верификация"
                description="Подтвердите телефон и документы, чтобы откликаться на заявки."
                action={
                  <Button asChild size="sm">
                    <Link to={routes.executorProfile}>
                      <BadgeCheck className="size-4" />
                      К верификации
                    </Link>
                  </Button>
                }
              />
            ) : (
              <Alert
                tone="destructive"
                title="Не удалось отправить отклик"
                description={getErrorMessage(mutation.error)}
              />
            )
          ) : null}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Отправить отклик
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
