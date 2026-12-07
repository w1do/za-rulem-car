import { Mail, ShieldCheck, Sparkles, Timer } from 'lucide-react';

import { MagicLinkForm } from '@/features/auth/ui/magic-link-form';

const benefits = [
  {
    icon: Timer,
    title: 'Заявка за минуту',
    description: 'Точка на карте, тип услуги и контакт — без регистрации и пароля.',
  },
  {
    icon: ShieldCheck,
    title: 'Проверенные исполнители',
    description: 'Откликаются только верифицированные экипажи с активной подпиской.',
  },
  {
    icon: Mail,
    title: 'Вход по email',
    description: 'Одноразовая ссылка вместо пароля. Одна кнопка в письме — и вы в кабинете.',
  },
];

export function AuthLoginPage() {
  return (
    <div className="container grid min-h-[70vh] items-center gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="hidden space-y-8 lg:block">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            Быстрый вход без пароля
          </span>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Ваши заявки и отклики <span className="text-gradient">в одном кабинете</span>
          </h1>
          <p className="max-w-lg text-muted-foreground">
            Войдите по email, чтобы управлять заявками, выбирать исполнителей и оплачивать
            срочность.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {benefits.map((benefit) => (
            <div key={benefit.title} className="glass rounded-xl p-4">
              <benefit.icon className="size-5 text-primary" />
              <p className="mt-3 text-sm font-medium">{benefit.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{benefit.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        <MagicLinkForm />
      </div>
    </div>
  );
}
