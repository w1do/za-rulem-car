import { Plus } from 'lucide-react';
import { useState } from 'react';

import { useCreateUrgencyRule } from '@/features/admin-urgency-rules/model/use-create-urgency-rule';
import { urgencyFallbackLabels } from '@/shared/config/labels';
import { formatMoney, parseMoneyToMinor } from '@/shared/lib/format';
import type { UrgencyAmounts } from '@/shared/api/types/admin';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { toast } from '@/shared/ui/use-toast';

type AmountKey = keyof UrgencyAmounts;

const amountFields: ReadonlyArray<{
  key: AmountKey;
  label: string;
  hint: string;
  readOnly?: boolean;
}> = [
  {
    key: 'standard',
    label: `Надбавка «${urgencyFallbackLabels.standard}», ₽`,
    hint: 'Базовая заявка публикуется без надбавки — всегда 0',
    readOnly: true,
  },
  {
    key: 'urgent',
    label: `Надбавка «${urgencyFallbackLabels.urgent}», ₽`,
    hint: 'Сумма с клиента за срочную заявку',
  },
  {
    key: 'critical',
    label: `Надбавка «${urgencyFallbackLabels.critical}», ₽`,
    hint: 'Сумма с клиента за критическую заявку',
  },
];

type AmountValues = Record<AmountKey, string>;

const initialAmounts: AmountValues = { standard: '0', urgent: '', critical: '' };

export function UrgencyRuleFormDialog() {
  const [values, setValues] = useState<AmountValues>(initialAmounts);
  const [errors, setErrors] = useState<Partial<Record<AmountKey, string>>>({});
  const mutation = useCreateUrgencyRule();

  const updateValue = (key: AmountKey, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSubmit = async (): Promise<boolean> => {
    const nextErrors: Partial<Record<AmountKey, string>> = {};
    const amounts: UrgencyAmounts = { standard: 0, urgent: 0, critical: 0 };

    amountFields.forEach((field) => {
      const minor = parseMoneyToMinor(values[field.key]);
      if (minor === null) {
        nextErrors[field.key] = 'Укажите сумму в рублях';
        return;
      }
      if (field.key !== 'standard' && minor <= 0) {
        nextErrors[field.key] = 'Сумма должна быть больше нуля';
        return;
      }
      amounts[field.key] = minor;
    });

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return false;
    }

    await mutation.mutateAsync({ amounts });
    toast({
      variant: 'success',
      title: 'Версия правила создана',
      description: 'Новая версия применяется только к новым заявкам.',
    });
    return true;
  };

  const totalMinor =
    amountFields.reduce((sum, field) => sum + (parseMoneyToMinor(values[field.key]) ?? 0), 0);

  return (
    <FormDialog
      trigger={
        <Button>
          <Plus className="size-4" />
          Добавить версию
        </Button>
      }
      title="Новая версия правила надбавки"
      description="Суммы в рублях переводятся в копейки. Каждое сохранение создаёт новую версию правила; существующие заявки сохраняют прежний снимок стоимости."
      submitLabel="Сохранить версию"
      onSubmit={handleSubmit}
    >
      {amountFields.map((field) => (
        <FormField
          key={field.key}
          label={field.label}
          htmlFor={`urgency-amount-${field.key}`}
          hint={field.hint}
          error={errors[field.key]}
        >
          <Input
            id={`urgency-amount-${field.key}`}
            inputMode="decimal"
            value={values[field.key]}
            disabled={field.readOnly}
            placeholder={field.key === 'standard' ? '0' : '500'}
            onChange={(event) => updateValue(field.key, event.target.value)}
          />
        </FormField>
      ))}

      <div className="rounded-lg border border-primary/25 bg-primary/[0.06] px-3 py-2 text-sm text-muted-foreground">
        {totalMinor > 0
          ? `Максимальная надбавка: ${formatMoney(totalMinor)}`
          : 'Предпросмотр надбавки появится после ввода сумм'}
      </div>
    </FormDialog>
  );
}
