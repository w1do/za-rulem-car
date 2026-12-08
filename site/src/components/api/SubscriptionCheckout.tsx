import { useState } from 'react';
import { createBrowserApi } from '@/lib/api/browser';
import { checkoutErrorMessage } from '@/lib/api/checkout';
import { formatMoneyMinor } from '@/lib/api/labels';
import type { Plan } from '@/lib/api/types';
import './SubscriptionCheckout.css';

export interface Props {
  /** Активные тарифы из `/api/v1/billing/plans`. */
  plans: readonly Plan[];
}

type State =
  | { readonly kind: 'idle' }
  | { readonly kind: 'pending'; readonly planCode: string }
  | { readonly kind: 'paid'; readonly paymentId: string; readonly paymentUrl: string }
  | { readonly kind: 'error'; readonly message: string };

/** Ключ идемпотентности: повтор клика в ту же минуту не создаёт второй платёж. */
function idempotencyKey(planCode: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${String(Date.now())}-${Math.random().toString(36).slice(2, 10)}`;
  return `sub-${planCode}-${random}`;
}

/**
 * Оформление подписки исполнителя: `POST /api/v1/billing/subscriptions/checkout`
 * через same-origin прокси `/api/platform`, ключ идемпотентности — в заголовке.
 * Ссылку на оплату отдаёт шлюз; пока он не подключён, экран объясняет это словами.
 */
export default function SubscriptionCheckout({ plans }: Props) {
  const [state, setState] = useState<State>({ kind: 'idle' });

  const checkout = async (plan: Plan): Promise<void> => {
    if (state.kind === 'pending') return;
    setState({ kind: 'pending', planCode: plan.code });
    try {
      const payment = await createBrowserApi().checkoutSubscription(plan.code, idempotencyKey(plan.code));
      setState({ kind: 'paid', paymentId: payment.payment_id, paymentUrl: payment.payment_url });
    } catch (error) {
      setState({ kind: 'error', message: checkoutErrorMessage(error) });
    }
  };

  return (
    <div className="plan-checkout">
      <ul className="plan-checkout__list">
        {plans.map((plan) => (
          <li className="plan-checkout__item" key={plan.code}>
            <div>
              <strong>{plan.name}</strong>
              <span className="plan-checkout__price">{formatMoneyMinor(plan.price_minor)}</span>
              <span className="plan-checkout__note">{plan.interval === 'year' ? 'в год' : 'в месяц'}</span>
            </div>
            <button
              className="plan-checkout__button"
              type="button"
              disabled={state.kind === 'pending'}
              onClick={() => void checkout(plan)}
            >
              {state.kind === 'pending' && state.planCode === plan.code ? 'Оформляем…' : 'Оформить'}
            </button>
          </li>
        ))}
      </ul>
      {state.kind === 'paid' ? (
        <div className="plan-checkout__success" role="status">
          <p>Платёж создан, номер {state.paymentId}.</p>
          {state.paymentUrl !== '' ? (
            <a className="plan-checkout__link" href={state.paymentUrl}>
              Перейти к оплате
            </a>
          ) : (
            <p>Ссылку на оплату пришлём на вашу почту.</p>
          )}
        </div>
      ) : null}
      {state.kind === 'error' ? (
        <p className="plan-checkout__error" role="alert">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
