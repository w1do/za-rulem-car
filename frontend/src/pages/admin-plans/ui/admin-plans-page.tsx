import { PageHeader } from '@/shared/ui/page-header';
import { AdminPlansPanel } from '@/widgets/admin-plans-panel/ui/admin-plans-panel';

export function AdminPlansPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Тарифы и планы"
        description="Планы подписки для исполнителей: цена, период, возможности и доступность."
      />
      <AdminPlansPanel />
    </div>
  );
}
