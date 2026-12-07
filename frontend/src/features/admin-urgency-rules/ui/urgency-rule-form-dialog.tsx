import { Plus } from 'lucide-react';
import { useState } from 'react';

import { useCreateUrgencyRule } from '@/features/admin-urgency-rules/model/use-create-urgency-rule';
import { formatMoney, parseMoneyToMinor } from '@/shared/lib/format';
import type { PublicMetaOption } from '@/shared/api/types/catalog';
import type { UrgencyRuleKind } from '@/shared/api/types/admin';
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

interface UrgencyRuleFormDialogProps {
  urgencyOptions: PublicMetaOption[];
}

export function UrgencyRuleFormDialog({ urgencyOptions }: UrgencyRuleFormDialogProps) {
  const [urgencyLevel, setUrgencyLevel] = useState(urgencyOptions[0]?.code ?? '');
  const [kind, setKind] = useState<UrgencyRuleKind>('percent');
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useCreateUrgencyRule();

  const handleSubmit = async (): Promise<boolean> => {
    const nextErrors: Record<string, string> = {};
    if (!urgencyLevel) {
      nextErrors.urgency_level = 'Выберите уровень срочности';
    }
    const numericValue = Number(value.replace(',', '.'));
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      nextErrors.value = 'Укажите положительное значение';
    } else if (kind === 'percent' && numericValue > 100) {
      nextErrors.value = 'Процент не больше 100';
    }
    const normalizedValue = kind === 'fixed' ? parseMoneyToMinor(value) : numericValue;
    if (normalizedValue === null) {
      nextErrors.value = 'Укажите сумму в рублях';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || normalizedValue === null) {
      return false;
    }
    await mutation.mutateAsync({
      urgency_level: urgencyLevel,
      kind,
      value: normalizedValue,
      note: note.trim() || undefined,
      is_active: isActive,
    });
    toast({
      variant: 'success',
      title: 'Правило создано',
      description: 'Новая версия применяется только к новым заявкам.',
    });
    return true;
  };

  return (
    <FormDialog
      trigger={
        <Button>
          <Plus className="size-4" />
          Добавить правило
        </Button>
      }
      title="Новое правило надбавки"
      description="Каждое изменение создаёт новую версию правила. Существующие заявки сохраняют прежний снимок стоимости."
      submitLabel="Сохранить правило"
      onSubmit={handleSubmit}
    >
      <FormField
        label="Уровень срочности"
        htmlFor="urgency-level"
        required
        error={errors.urgency_level}
      >
        <Select value={urgencyLevel} onValueChange={setUrgencyLevel}>
          <SelectTrigger id="urgency-level">
            <SelectValue placeholder="Выберите уровень" />
          </SelectTrigger>
          <SelectContent>
            {urgencyOptions.map((option) => (
              <SelectItem key={option.code} value={option.code}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Тип надбавки" htmlFor="urgency-kind" required>
          <Select value={kind} onValueChange={(nextKind) => setKind(nextKind as UrgencyRuleKind)}>
            <SelectTrigger id="urgency-kind">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="percent">Процент от стоимости</SelectItem>
              <SelectItem value="fixed">Фиксированная сумма</SelectItem>
            </SelectContent>
          </Select>
        </FormField>

        <FormField
          label={kind === 'percent' ? 'Процент, %' : 'Сумма, ₽'}
          htmlFor="urgency-value"
          required
          error={errors.value}
        >
          <Input
            id="urgency-value"
            inputMode="decimal"
            value={value}
            placeholder={kind === 'percent' ? '15' : '500'}
            onChange={(event) => {
              setValue(event.target.value);
              setErrors((current) => ({ ...current, value: '' }));
            }}
          />
        </FormField>
      </div>

      <div className="rounded-lg border border-primary/25 bg-primary/[0.06] px-3 py-2 text-sm text-muted-foreground">
        {value && kind === 'fixed' && parseMoneyToMinor(value) !== null
          ? `Клиент доплатит ${formatMoney(parseMoneyToMinor(value) ?? 0)}`
          : value && kind === 'percent'
            ? `Клиент доплатит ${value}% от стоимости заявки`
            : 'Предпросмотр надбавки появится после ввода значения'}
      </div>

      <FormField label="Комментарий" htmlFor="urgency-note" hint="Для истории версий">
        <Textarea
          id="urgency-note"
          value={note}
          rows={2}
          placeholder="Например: весенний тариф на срочные заявки"
          onChange={(event) => setNote(event.target.value)}
        />
      </FormField>

      <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2.5">
        <div>
          <p className="text-sm font-medium">Правило активно</p>
          <p className="text-xs text-muted-foreground">Применяется к новым заявкам</p>
        </div>
        <Switch checked={isActive} onCheckedChange={setIsActive} />
      </div>
    </FormDialog>
  );
}
