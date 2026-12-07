import { PageHeader } from '@/shared/ui/page-header';
import { AdminBannersPanel } from '@/widgets/admin-banners-panel/ui/admin-banners-panel';

export function AdminBannersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Баннеры"
        description="Рекламные материалы с периодом показа, местом размещения и ссылкой перехода."
      />
      <AdminBannersPanel />
    </div>
  );
}
