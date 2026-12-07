import { ClipboardList } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { ClientRequestDetail } from '@/widgets/client-request-detail/ui/client-request-detail';
import { routes } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';

export function ClientRequestDetailPage() {
  const { id } = useParams();
  const requestId = Number(id);

  if (!Number.isInteger(requestId) || requestId <= 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="Некорректная заявка"
        description="Проверьте ссылку или вернитесь к списку заявок."
        action={
          <Button asChild variant="outline">
            <Link to={routes.clientRequests}>К моим заявкам</Link>
          </Button>
        }
      />
    );
  }

  return <ClientRequestDetail requestId={requestId} />;
}
