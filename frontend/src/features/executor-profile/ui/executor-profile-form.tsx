import { Loader2, LocateFixed, Save } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { useMeta } from '@/entities/catalog/model/use-meta';
import { useSaveExecutorProfile } from '@/features/executor-profile/model/use-save-executor-profile';
import { DEFAULT_MAP_CENTER, DEFAULT_PARTNERS_RADIUS_KM } from '@/shared/config/constants';
import { serviceTypeFallbackLabels } from '@/shared/config/labels';
import { getErrorMessage, getErrorStatus } from '@/shared/lib/errors';
import { isPhone } from '@/shared/lib/validation';
import type { PublicMetaOption } from '@/shared/api/types/catalog';
import type { ExecutorProfile, ExecutorProfilePayload } from '@/shared/api/types/executor';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/use-toast';

const fallbackServiceTypes: PublicMetaOption[] = Object.entries(serviceTypeFallbackLabels).map(
  ([value, label]) => ({ value, label }),
);

interface ExecutorProfileFormProps {
  profile?: ExecutorProfile;
}

interface FormValues {
  company_name: string;
  description: string;
  phone: string;
  base_lat: string;
  base_lon: string;
  radius_km: string;
  service_types: string[];
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

function parseCoordinate(value: string): number {
  return Number.parseFloat(value.replace(',', '.'));
}

export function ExecutorProfileForm({ profile }: ExecutorProfileFormProps) {
  const { data: meta } = useMeta();
  const [values, setValues] = useState<FormValues>(() => ({
    company_name: profile?.company_name ?? '',
    description: profile?.description ?? '',
    phone: profile?.phone ?? '',
    base_lat: String(profile?.base_lat ?? DEFAULT_MAP_CENTER.lat),
    base_lon: String(profile?.base_lon ?? DEFAULT_MAP_CENTER.lon),
    radius_km: String(profile?.radius_km ?? DEFAULT_PARTNERS_RADIUS_KM),
    service_types: profile?.service_types ?? [],
  }));
  const [errors, setErrors] = useState<FormErrors>({});
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(profile !== undefined);
  const mutation = useSaveExecutorProfile();

  const serviceOptions = meta && meta.service_types.length > 0 ? meta.service_types : fallbackServiceTypes;

  const updateValue = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const toggleServiceType = (value: string) => {
    setValues((current) => ({
      ...current,
      service_types: current.service_types.includes(value)
        ? current.service_types.filter((item) => item !== value)
        : [...current.service_types, value],
    }));
    setErrors((current) => ({ ...current, service_types: undefined }));
  };

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setGeoError('Браузер не поддерживает геолокацию');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoError(null);
        setValues((current) => ({
          ...current,
          base_lat: position.coords.latitude.toFixed(6),
          base_lon: position.coords.longitude.toFixed(6),
        }));
        setErrors((current) => ({ ...current, base_lat: undefined, base_lon: undefined }));
      },
      () => setGeoError('Не удалось получить геопозицию'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const latNumber = parseCoordinate(values.base_lat);
    const lonNumber = parseCoordinate(values.base_lon);
    const radiusNumber = Number(values.radius_km);

    if (values.company_name.trim().length < 2) {
      nextErrors.company_name = 'Укажите название или имя';
    }
    if (values.service_types.length === 0) {
      nextErrors.service_types = 'Выберите хотя бы одну услугу';
    }
    if (!Number.isFinite(latNumber) || latNumber < -90 || latNumber > 90) {
      nextErrors.base_lat = 'Широта от -90 до 90';
    }
    if (!Number.isFinite(lonNumber) || lonNumber < -180 || lonNumber > 180) {
      nextErrors.base_lon = 'Долгота от -180 до 180';
    }
    if (!Number.isInteger(radiusNumber) || radiusNumber < 1 || radiusNumber > 500) {
      nextErrors.radius_km = 'Радиус от 1 до 500 км';
    }
    if (values.phone.trim() !== '' && !isPhone(values.phone)) {
      nextErrors.phone = 'Укажите корректный телефон';
    }
    if (values.description.trim().length > 2000) {
      nextErrors.description = 'Не больше 2000 символов';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const payload: ExecutorProfilePayload = {
      company_name: values.company_name.trim(),
      description: values.description.trim() || undefined,
      phone: values.phone.trim() || undefined,
      service_types: values.service_types,
      base_lat: latNumber,
      base_lon: lonNumber,
      radius_km: radiusNumber,
    };

    try {
      await mutation.mutateAsync({ payload, isEditing });
    } catch (error) {
      if (isEditing || getErrorStatus(error) !== 409) {
        return;
      }
      setIsEditing(true);
      try {
        await mutation.mutateAsync({ payload, isEditing: true });
      } catch {
        return;
      }
    }
    setIsEditing(true);
    toast({
      variant: 'success',
      title: 'Профиль сохранён',
      description: 'Профиль виден клиентам после отклика на заявку.',
    });
  };

  return (
    <Card className="p-5">
      <div className="mb-4 space-y-1">
        <p className="text-base font-semibold">
          {isEditing ? 'Профиль исполнителя' : 'Заполните профиль исполнителя'}
        </p>
        <p className="text-sm text-muted-foreground">
          Название, услуги и база выезда. Клиенты видят профиль после отклика на заявку.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Название или имя"
            htmlFor="executor-company"
            required
            error={errors.company_name}
          >
            <Input
              id="executor-company"
              placeholder="ИП Иванов / экипаж «Топливо 24»"
              value={values.company_name}
              onChange={(event) => updateValue('company_name', event.target.value)}
            />
          </FormField>

          <FormField
            label="Телефон"
            htmlFor="executor-phone"
            hint="Необязательно — телефон из верификации"
            error={errors.phone}
          >
            <Input
              id="executor-phone"
              type="tel"
              inputMode="tel"
              placeholder="+7 900 000-00-00"
              value={values.phone}
              onChange={(event) => updateValue('phone', event.target.value)}
            />
          </FormField>
        </div>

        <FormField label="Описание услуг" htmlFor="executor-description" error={errors.description}>
          <Textarea
            id="executor-description"
            placeholder="Что делаете: доставка бензина и дизеля, запуск двигателя, эвакуация"
            value={values.description}
            onChange={(event) => updateValue('description', event.target.value)}
            rows={3}
          />
        </FormField>

        <FormField label="Типы услуг" required error={errors.service_types}>
          <div className="grid gap-2 sm:grid-cols-2">
            {serviceOptions.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-border/60 px-3 py-2 text-sm transition-colors duration-200 hover:border-primary/40"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={values.service_types.includes(option.value)}
                  onChange={() => toggleServiceType(option.value)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Широта базы" htmlFor="executor-lat" required error={errors.base_lat}>
            <Input
              id="executor-lat"
              inputMode="decimal"
              value={values.base_lat}
              placeholder="55.7558"
              onChange={(event) => updateValue('base_lat', event.target.value)}
            />
          </FormField>
          <FormField label="Долгота базы" htmlFor="executor-lon" required error={errors.base_lon}>
            <Input
              id="executor-lon"
              inputMode="decimal"
              value={values.base_lon}
              placeholder="37.6173"
              onChange={(event) => updateValue('base_lon', event.target.value)}
            />
          </FormField>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <FormField
            label="Радиус выезда, км"
            htmlFor="executor-radius"
            required
            error={errors.radius_km}
            className="w-40"
          >
            <Input
              id="executor-radius"
              inputMode="numeric"
              value={values.radius_km}
              placeholder="50"
              onChange={(event) => updateValue('radius_km', event.target.value)}
            />
          </FormField>
          <Button type="button" variant="outline" onClick={handleLocate}>
            <LocateFixed className="size-4" />
            Взять из геолокации
          </Button>
        </div>
        {geoError ? <p className="text-xs text-destructive">{geoError}</p> : null}

        {mutation.isError ? (
          <Alert
            tone="destructive"
            title="Не удалось сохранить профиль"
            description={getErrorMessage(mutation.error)}
          />
        ) : null}

        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {isEditing ? 'Сохранить профиль' : 'Создать профиль'}
        </Button>
      </form>
    </Card>
  );
}
