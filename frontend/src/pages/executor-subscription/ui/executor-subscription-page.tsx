import { PageHeader } from '@/shared/ui/page-header';
import { ExecutorSubscriptionPanel } from '@/widgets/executor-subscription/ui/executor-subscription-panel';

export function ExecutorSubscriptionPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Подписка исполнителя"
        description="Тарифы открывают полные данные заявок и отклики. Оплата — через безопасный платёжный шлюз."
      />
      <ExecutorSubscriptionPanel />
    </div>
  );
}
