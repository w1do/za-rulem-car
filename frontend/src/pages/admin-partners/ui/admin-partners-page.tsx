import { PageHeader } from '@/shared/ui/page-header';
import { AdminPartnersPanel } from '@/widgets/admin-partners-panel/ui/admin-partners-panel';

export function AdminPartnersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Партнёры"
        description="Полные карточки автосервисов, заправок и служб: категория, адрес, координаты, логотип, ссылки и период показа."
      />
      <AdminPartnersPanel />
    </div>
  );
}
