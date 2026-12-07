import { PageHeader } from '@/shared/ui/page-header';
import { ExecutorProfilePanel } from '@/widgets/executor-profile/ui/executor-profile-panel';

export function ExecutorProfilePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Профиль и верификация"
        description="Заполните карточку исполнителя и подтвердите документы — без этого отклики недоступны."
      />
      <ExecutorProfilePanel />
    </div>
  );
}
