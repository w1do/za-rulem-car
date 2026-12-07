import { PageHeader } from '@/shared/ui/page-header';
import { ExecutorFeed } from '@/widgets/executor-feed/ui/executor-feed';

export function ExecutorFeedPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Лента заявок"
        description="Заявки клиентов по всей России. Откликайтесь с ценой и сообщением — клиент выберет исполнителя."
      />
      <ExecutorFeed />
    </div>
  );
}
