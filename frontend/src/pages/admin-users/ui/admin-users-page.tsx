import { PageHeader } from '@/shared/ui/page-header';
import { AdminUsersTable } from '@/widgets/admin-users-table/ui/admin-users-table';

export function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Пользователи"
        description="Поиск по email, роли, верификация исполнителей и ручная активация подписки."
      />
      <AdminUsersTable />
    </div>
  );
}
