import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';

import { useSavePlan } from '@/features/admin-plans/model/use-save-plan';
import { planIntervalOptions } from '@/shared/config/labels';
import { formatMoneyInput, parseMoneyToMinor } from '@/shared/lib/format';
import type { AdminPlan } from '@/shared/api/types/admin';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Switch } from '@/shared/ui/switch';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/use-toast';

const CODE_PATTERN = /^[a-z0-9_-]{2,32}$/;

interface PlanFormDialogProps {
  plan?: AdminPlan;
}

export function PlanFormDialog({ plan }: PlanFormDialogProps) {
  const [code, setCode] = useState(plan?.code ?? '');
  const [name, setName] = useState(plan?.name ?? '');
  const [price, setPrice] = useState(plan ? formatMoneyInput(plan.price_minor) : '');
  const [interval, setPlanInterval] = useState(plan?.interval ?? 'month');
  const [description, setDescription] = useState(plan?.description ?? '');
  const [features, setFeatures] = useState((plan?.features ?? []).join('\n'));
  const [isActive, setIsActive] = useState(plan?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useSavePlan();

  const isEditing = plan !== undefined;

  const handleSubmit = async (): Promise<boolean> => {
    const nextErrors: Record<string, string> = {};
    if (!CODE_PATTERN.test(code.trim())) {
      nextErrors.code = 'Латиница, цифры, дефис или подчёркивание — от 2 до 32 символов';
    }
    if (name.trim().length < 2) {
      nextErrors.name = 'Укажите название тарифа';
    }
    const priceMinor = parseMoneyToMinor(price);
    if (priceMinor === null || priceMinor < 0) {
      nextErrors.price = 'Укажите стоимость в рублях';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || priceMinor === null) {
      return false;
    }
    const featuresList = features
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '');
    await mutation.mutateAsync(
      isEditing
        ? {
            planId: plan.id,
            payload: {
              name: name.trim(),
              description: description.trim() || undefined,
              price_minor: priceMinor,
              interval,
              features: featuresList,
              is_active: isActive,
            },
          }
        : {
            payload: {
              code: code.trim(),
              name: name.trim(),
              description: description.trim() || undefined,
              price_minor: priceMinor,
              interval,
              features: featuresList,
              is_active: isActive,
            },
          },
    );
    toast({ variant: 'success', title: isEditing ? 'Тариф обновлён' : 'Тариф создан' });
    return true;
  };

  return (
    <FormDialog
      trigger={
        isEditing ? (
          <Button variant="ghost" size="icon" className="size-8" aria-label="Изменить тариф" title="Изменить тариф">
            <Pencil className="size-4" />
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" />
            Добавить тариф
          </Button>
        )
      }
      title={isEditing ? `Тариф «${plan.name}»` : 'Новый тариф'}
      description="Тарифы видят исполнители на странице подписки. Код используется в платежах и не меняется."
      submitLabel={isEditing ? 'Сохранить тариф' : 'Создать тариф'}
      onSubmit={handleSubmit}
      
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Код" htmlFor="plan-code" required error={errors.code}>
          <Input
            id="plan-code"
            value={code}
            disabled={isEditing}
            placeholder="pro"
            onChange={(event) => {
              setCode(event.target.value);
              setErrors((current) => ({ ...current, code: '' }));
            }}
          />
        </FormField>
        <FormField label="Название" htmlFor="plan-name" required error={errors.name}>
          <Input
            id="plan-name"
            value={name}
            placeholder="Профессиональный"
            onChange={(event) => {
              setName(event.target.value);
              setErrors((current) => ({ ...current, name: '' }));
            }}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Стоимость, ₽" htmlFor="plan-price" required error={errors.price}>
          <Input
            id="plan-price"
            inputMode="decimal"
            value={price}
            placeholder="2990"
            onChange={(event) => {
              setPrice(event.target.value);
              setErrors((current) => ({ ...current, price: '' }));
            }}
          />
        </FormField>
        <FormField label="Период оплаты" htmlFor="plan-interval" required>
          <Select value={interval} onValueChange={setPlanInterval}>
            <SelectTrigger id="plan-interval">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {planIntervalOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField label="Описание" htmlFor="plan-description">
        <Textarea
          id="plan-description"
          value={description}
          rows={3}
          placeholder="Кому подходит тариф"
          onChange={(event) => setDescription(event.target.value)}
        />
      </FormField>

      <FormField
        label="Возможности"
        htmlFor="plan-features"
        hint="Каждая возможность — с новой строки"
      >
        <Textarea
          id="plan-features"
          value={features}
          rows={4}
          placeholder={'Полные данные заявок\nОтклики без ограничений\nПриоритет в выдаче'}
          onChange={(event) => setFeatures(event.target.value)}
        />
      </FormField>

      <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2.5">
        <div>
          <p className="text-sm font-medium">Тариф активен</p>
          <p className="text-xs text-muted-foreground">Неактивные тарифы недоступны для покупки</p>
        </div>
        <Switch checked={isActive} onCheckedChange={setIsActive} />
      </div>
    </FormDialog>
  );
}
