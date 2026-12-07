import { PageHeader } from '@/shared/ui/page-header';
import { ClientRequestsList } from '@/widgets/client-requests-list/ui/client-requests-list';

export function ClientRequestsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Мои заявки"
        description="Отклики исполнителей, выбор цены, отмена и оплата срочности — в одном месте."
      />
      <ClientRequestsList />
    </div>
  );
}
