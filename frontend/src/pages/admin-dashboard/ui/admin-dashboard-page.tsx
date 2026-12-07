import { PageHeader } from '@/shared/ui/page-header';
import { AdminDashboardOverview } from '@/widgets/admin-dashboard/ui/admin-dashboard-overview';

export function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Дашборд"
        description="Ключевые метрики маркетплейса за период: заявки, отклики, платежи и подписки."
      />
      <AdminDashboardOverview />
    </div>
  );
}
