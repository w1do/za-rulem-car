import { ArrowUpRight } from 'lucide-react';

import { publicLinkHref } from '@/entities/catalog/lib/public-link';
import type { PublicBanner } from '@/shared/api/types/catalog';
import { Badge } from '@/shared/ui/badge';

export function AffiliateLinkCard({ banner }: { banner: PublicBanner }) {
  const href = publicLinkHref(banner.link_id, banner.target_url);

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer sponsored"
      className="group flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-surface/40 px-3 py-2.5 text-sm transition-all duration-200 hover:border-primary/40 hover:bg-primary/[0.06]"
    >
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate">{banner.title}</span>
        <Badge variant="outline" className="shrink-0">
          Реклама
        </Badge>
      </span>
      <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
    </a>
  );
}
