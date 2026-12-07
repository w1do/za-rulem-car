import { CalendarClock } from 'lucide-react';
import { useState } from 'react';

import { useManualSubscription } from '@/features/admin-users/model/use-admin-user-mutations';
import { formatMoney } from '@/shared/lib/format';
import type { AdminPlan, AdminUser } from '@/shared/api/types/admin';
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
import { toast } from '@/shared/ui/use-toast';

interface ManualSubscriptionDialogProps {
  user: AdminUser;
  plans: AdminPlan[];
}

export function ManualSubscriptionDialog({ user, plans }: ManualSubscriptionDialogProps) {
  const activePlans = plans.filter((plan) => plan.is_active);
  const [planCode, setPlanCode] = useState(activePlans[0]?.code ?? plans[0]?.code ?? '');
  const [months, setMonths] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const mutation = useManualSubscription();

  return (
    <FormDialog
      trigger={
        <Button variant="ghost" size="icon" className="size-8" aria-label="Ручная подписка" title="Ручная подписка">
          <CalendarClock className="size-4" />
        </Button>
      }
      title={`Ручная активация подписки для ${user.email}`}
      description="Используйте, если платёжный шлюз не обработал оплату. Активация выполняется поверх текущего срока."
      submitLabel="Активировать"
      onSubmit={async () => {
        const monthsNumber = Number(months);
        if (!planCode) {
          setError('Выберите тариф');
          return false;
        }
        if (!Number.isInteger(monthsNumber) || monthsNumber < 1 || monthsNumber > 12) {
          setError('Срок — от 1 до 12 месяцев');
          return false;
        }
        setError(null);
        await mutation.mutateAsync({
          user_id: user.id,
          plan_code: planCode,
          months: monthsNumber,
        });
        toast({
          variant: 'success',
          title: 'Подписка активирована',
          description: `Тариф «${plans.find((plan) => plan.code === planCode)?.name ?? planCode}» на ${monthsNumber} мес.`,
        });
        return true;
      }}
    >
      <FormField label="Тариф" htmlFor="manual-plan" required>
        <Select value={planCode} onValueChange={setPlanCode}>
          <SelectTrigger id="manual-plan">
            <SelectValue placeholder="Выберите тариф" />
          </SelectTrigger>
          <SelectContent>
            {plans.map((plan) => (
              <SelectItem key={plan.code} value={plan.code}>
                {plan.name} · {formatMoney(plan.price_minor)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      <FormField
        label="Срок, месяцев"
        htmlFor="manual-months"
        required
        error={error ?? undefined}
        hint="От 1 до 12"
      >
        <Input
          id="manual-months"
          type="number"
          min={1}
          max={12}
          value={months}
          onChange={(event) => {
            setMonths(event.target.value);
            setError(null);
          }}
        />
      </FormField>
    </FormDialog>
  );
}
