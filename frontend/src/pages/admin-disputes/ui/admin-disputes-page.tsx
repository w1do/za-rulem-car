import { PageHeader } from '@/shared/ui/page-header';
import { AdminDisputesPanel } from '@/widgets/admin-disputes-panel/ui/admin-disputes-panel';

export function AdminDisputesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Споры"
        description="Обращения клиентов с историей: статус, комментарий администратора и решение."
      />
      <AdminDisputesPanel />
    </div>
  );
}
