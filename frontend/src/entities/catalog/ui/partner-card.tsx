import { BadgeCheck, Building2, MapPin } from 'lucide-react';

import { partnerCategoryLabels } from '@/shared/config/labels';
import { formatDistance } from '@/shared/lib/format';
import type { NearbyPartner } from '@/shared/api/types/catalog';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';

export function PartnerCard({ partner }: { partner: NearbyPartner }) {
  return (
    <Card className="flex animate-fade-in items-start gap-3 p-4 transition-colors duration-200 hover:border-primary/35">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-secondary/70 text-primary">
        <Building2 className="size-5" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold">{partner.name}</p>
          {partner.is_ad ? <Badge variant="outline">Реклама</Badge> : null}
        </div>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <BadgeCheck className="size-3.5" />
          {partnerCategoryLabels[partner.category] ?? partner.category}
        </p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3.5" />
          <span className="truncate">{partner.address}</span>
        </p>
      </div>
      <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">
        {formatDistance(partner.distance_km)}
      </span>
    </Card>
  );
}
