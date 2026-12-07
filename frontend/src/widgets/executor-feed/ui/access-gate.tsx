import { BadgeCheck, Lock, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

import { routes } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';

interface AccessGateProps {
  kind: 'subscription' | 'verification';
}

const content = {
  subscription: {
    icon: Wallet,
    title: 'Нужна подписка исполнителя',
    description:
      'Полные данные заявок, контакты клиентов и отклики доступны по подписке. Оформите план — и лента откроется сразу после оплаты.',
    primaryLabel: 'Выбрать тариф',
    primaryTo: routes.executorSubscription,
    secondaryLabel: 'Проверить профиль',
    secondaryTo: routes.executorProfile,
  },
  verification: {
    icon: BadgeCheck,
    title: 'Нужна верификация',
    description:
      'Подтвердите телефон и документы, чтобы видеть контакты клиентов и откликаться на заявки. Проверка занимает до одного рабочего дня.',
    primaryLabel: 'Пройти верификацию',
    primaryTo: routes.executorProfile,
    secondaryLabel: 'Мои тарифы',
    secondaryTo: routes.executorSubscription,
  },
} as const;

export function AccessGate({ kind }: AccessGateProps) {
  const gate = content[kind];
  const Icon = gate.icon;

  return (
    <Card className="relative overflow-hidden p-8 text-center">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
      <div className="relative mx-auto max-w-lg space-y-4">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
          <Icon className="size-7" />
        </span>
        <div className="space-y-2">
          <p className="text-xl font-semibold">{gate.title}</p>
          <p className="text-sm text-muted-foreground">{gate.description}</p>
        </div>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <Button asChild>
            <Link to={gate.primaryTo}>{gate.primaryLabel}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={gate.secondaryTo}>{gate.secondaryLabel}</Link>
          </Button>
        </div>
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3.5" />
          Данные заявок защищены: доступ получают только проверенные исполнители
        </p>
      </div>
    </Card>
  );
}
