import { Loader2, Save } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { useSaveExecutorProfile } from '@/features/executor-profile/model/use-save-executor-profile';
import { getErrorMessage } from '@/shared/lib/errors';
import { isPhone } from '@/shared/lib/validation';
import type { ExecutorProfile } from '@/shared/api/types/executor';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/use-toast';

interface ExecutorProfileFormProps {
  profile?: ExecutorProfile;
}

export function ExecutorProfileForm({ profile }: ExecutorProfileFormProps) {
  const [companyName, setCompanyName] = useState(profile?.company_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [description, setDescription] = useState(profile?.description ?? '');
  const [errors, setErrors] = useState<{ company_name?: string; phone?: string }>({});
  const mutation = useSaveExecutorProfile();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: { company_name?: string; phone?: string } = {};
    if (companyName.trim().length < 2) {
      nextErrors.company_name = 'Укажите название или имя';
    }
    if (!isPhone(phone)) {
      nextErrors.phone = 'Укажите телефон для связи';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    try {
      await mutation.mutateAsync({
        company_name: companyName.trim(),
        phone: phone.trim(),
        description: description.trim() || undefined,
      });
      toast({
        variant: 'success',
        title: 'Профиль сохранён',
        description: 'Профиль виден клиентам после отклика на заявку.',
      });
    } catch {
      setErrors({});
    }
  };

  return (
    <Card className="p-5">
      <div className="mb-4 space-y-1">
        <p className="text-base font-semibold">Профиль исполнителя</p>
        <p className="text-sm text-muted-foreground">
          Как вас увидят клиенты: название, контакт и описание услуг.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Название или имя"
          htmlFor="executor-company"
          required
          error={errors.company_name}
        >
          <Input
            id="executor-company"
            placeholder="ИП Иванов / экипаж «Топливо 24»"
            value={companyName}
            onChange={(event) => {
              setCompanyName(event.target.value);
              setErrors((current) => ({ ...current, company_name: undefined }));
            }}
          />
        </FormField>

        <FormField label="Телефон" htmlFor="executor-phone" required error={errors.phone}>
          <Input
            id="executor-phone"
            type="tel"
            inputMode="tel"
            placeholder="+7 900 000-00-00"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              setErrors((current) => ({ ...current, phone: undefined }));
            }}
          />
        </FormField>

        <FormField label="Описание услуг" htmlFor="executor-description">
          <Textarea
            id="executor-description"
            placeholder="Что делаете: доставка бензина и дизеля, запуск двигателя, эвакуация"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
          />
        </FormField>

        {mutation.isError ? (
          <Alert
            tone="destructive"
            title="Не удалось сохранить профиль"
            description={getErrorMessage(mutation.error)}
          />
        ) : null}

        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Сохранить профиль
        </Button>
      </form>
    </Card>
  );
}
