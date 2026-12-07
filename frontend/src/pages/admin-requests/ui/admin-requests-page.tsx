import { PageHeader } from '@/shared/ui/page-header';
import { AdminRequestsTable } from '@/widgets/admin-requests-table/ui/admin-requests-table';

export function AdminRequestsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Заявки"
        description="Все заявки маркетплейса: поиск, фильтры, сортировка, горячие заявки и модерация."
      />
      <AdminRequestsTable />
    </div>
  );
}
