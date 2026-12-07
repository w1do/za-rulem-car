import { MapPin, Send, X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { resolveOptionLabel, useMeta } from '@/entities/catalog/model/use-meta';
import { useCreateRequest } from '@/features/create-request/model/use-create-request';
import { urgencyDescriptions, urgencyFallbackLabels } from '@/shared/config/labels';
import { formatMoney } from '@/shared/lib/format';
import { formatCoordinates, isServedCoordinate, type LatLon } from '@/shared/lib/geo';
import { getErrorMessage } from '@/shared/lib/errors';
import { isEmail, isPhone } from '@/shared/lib/validation';
import { toast } from '@/shared/ui/use-toast';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Skeleton } from '@/shared/ui/skeleton';
import { Textarea } from '@/shared/ui/textarea';

interface RequestCreateFormProps {
  point: LatLon | null;
  onClearPoint?: () => void;
  onCreated?: () => void;
}

interface FormValues {
  service_type: string;
  urgency: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  comment: string;
}

type FormErrors = Partial<Record<keyof FormValues | 'point', string>>;

const initialValues: FormValues = {
  service_type: '',
  urgency: '',
  contact_name: '',
  contact_phone: '',
  contact_email: '',
  comment: '',
};

export function RequestCreateForm({ point, onClearPoint, onCreated }: RequestCreateFormProps) {
  const { data: meta, isPending: isMetaPending, isError: isMetaError, error: metaError, refetch } = useMeta();
  const mutation = useCreateRequest();
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});

  const serviceType = values.service_type || meta?.service_types[0]?.value || '';
  const urgency = values.urgency || meta?.urgency_levels[0]?.value || '';
  const urgencyOption = meta?.urgency_levels.find((option) => option.value === urgency);

  const updateValue = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!point) {
      nextErrors.point = 'Поставьте точку на карте';
    } else if (!isServedCoordinate(point.lat, point.lon)) {
      nextErrors.point = 'Точка вне зоны обслуживания';
    }
    if (!serviceType) {
      nextErrors.service_type = 'Выберите тип услуги';
    } else if (meta && !meta.service_types.some((option) => option.value === serviceType)) {
      nextErrors.service_type = 'Выберите тип услуги из списка';
    }
    if (!urgency) {
      nextErrors.urgency = 'Выберите срочность';
    } else if (meta && !meta.urgency_levels.some((option) => option.value === urgency)) {
      nextErrors.urgency = 'Выберите срочность из списка';
    }
    if (values.contact_name.trim().length < 2) {
      nextErrors.contact_name = 'Укажите имя';
    }
    if (!isPhone(values.contact_phone)) {
      nextErrors.contact_phone = 'Укажите телефон для связи';
    }
    if (values.contact_email.trim() !== '' && !isEmail(values.contact_email)) {
      nextErrors.contact_email = 'Некорректный email';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!point || !validate()) {
      return;
    }
    try {
      await mutation.mutateAsync({
        service_type: serviceType,
        urgency,
        lat: point.lat,
        lon: point.lon,
        contact_name: values.contact_name.trim(),
        contact_phone: values.contact_phone.trim(),
        contact_email: values.contact_email.trim() || undefined,
        comment: values.comment.trim() || undefined,
      });
      setValues((current) => ({ ...current, comment: '' }));
      setErrors({});
      toast({
        variant: 'success',
        title: 'Заявка опубликована',
        description: 'Исполнители рядом увидят её на карте. Отклики появятся в кабинете.',
      });
      onCreated?.();
    } catch {
      setErrors({});
    }
  };

  return (
    <Card className="animate-slide-up p-5">
      <div className="mb-4 space-y-1">
        <p className="text-base font-semibold">Создать заявку</p>
        <p className="text-sm text-muted-foreground">
          Бесплатно. Надбавка за срочность — по желанию.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="space-y-1.5">
          <span className="text-sm font-medium">Точка на карте</span>
          {point ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/[0.08] px-3 py-2">
              <span className="flex items-center gap-2 text-sm">
                <MapPin className="size-4 text-primary" />
                {formatCoordinates(point.lat, point.lon)}
              </span>
              {onClearPoint ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={onClearPoint}
                  aria-label="Сбросить точку"
                >
                  <X className="size-4" />
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
              Кликните по карте, чтобы отметить место заявки
            </div>
          )}
          {errors.point ? <p className="text-xs text-destructive">{errors.point}</p> : null}
        </div>

        {isMetaPending ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : isMetaError ? (
          <Alert
            tone="destructive"
            title="Справочники недоступны"
            description={getErrorMessage(metaError)}
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Повторить
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Тип услуги" htmlFor="request-service" required error={errors.service_type}>
              <Select value={serviceType} onValueChange={(value) => updateValue('service_type', value)}>
                <SelectTrigger id="request-service">
                  <SelectValue placeholder="Выберите услугу" />
                </SelectTrigger>
                <SelectContent>
                  {meta?.service_types.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Срочность" htmlFor="request-urgency" required error={errors.urgency}>
              <Select value={urgency} onValueChange={(value) => updateValue('urgency', value)}>
                <SelectTrigger id="request-urgency">
                  <SelectValue placeholder="Выберите срочность" />
                </SelectTrigger>
                <SelectContent>
                  {meta?.urgency_levels.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>
        )}

        {urgency ? (
          <p className="text-xs text-muted-foreground">
            {urgencyDescriptions[urgency] ??
              `Уровень: ${resolveOptionLabel(meta?.urgency_levels, urgency, urgencyFallbackLabels)}`}
            {urgencyOption && urgencyOption.amount_minor > 0
              ? ` · надбавка ${formatMoney(urgencyOption.amount_minor)}`
              : null}
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Имя" htmlFor="request-name" required error={errors.contact_name}>
            <Input
              id="request-name"
              autoComplete="name"
              placeholder="Как к вам обращаться"
              value={values.contact_name}
              onChange={(event) => updateValue('contact_name', event.target.value)}
            />
          </FormField>
          <FormField label="Телефон" htmlFor="request-phone" required error={errors.contact_phone}>
            <Input
              id="request-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+7 900 000-00-00"
              value={values.contact_phone}
              onChange={(event) => updateValue('contact_phone', event.target.value)}
            />
          </FormField>
        </div>

        <FormField
          label="Email"
          htmlFor="request-email"
          hint="Необязательно — для копии откликов"
          error={errors.contact_email}
        >
          <Input
            id="request-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={values.contact_email}
            onChange={(event) => updateValue('contact_email', event.target.value)}
          />
        </FormField>

        <FormField label="Комментарий" htmlFor="request-comment" hint="Что случилось и что нужно">
          <Textarea
            id="request-comment"
            placeholder="Например: заглох на трассе, нужен бензин АИ-95, 10 литров"
            value={values.comment}
            onChange={(event) => updateValue('comment', event.target.value)}
            rows={3}
          />
        </FormField>

        {mutation.isError ? (
          <Alert
            tone="destructive"
            title="Не удалось создать заявку"
            description={getErrorMessage(mutation.error)}
          />
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          <Send className="size-4" />
          {mutation.isPending ? 'Публикуем…' : 'Опубликовать заявку'}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Контакты видят только проверенные исполнители с активной подпиской.
        </p>
      </form>
    </Card>
  );
}
