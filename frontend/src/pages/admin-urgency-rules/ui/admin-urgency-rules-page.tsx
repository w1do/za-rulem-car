import { PageHeader } from '@/shared/ui/page-header';
import { AdminUrgencyRulesPanel } from '@/widgets/admin-urgency-rules-panel/ui/admin-urgency-rules-panel';

export function AdminUrgencyRulesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Надбавка за срочность"
        description="Версионируемые правила: процент или фиксированная сумма, которая фиксируется в заявке как снимок."
      />
      <AdminUrgencyRulesPanel />
    </div>
  );
}
