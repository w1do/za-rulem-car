import { Megaphone } from 'lucide-react';

import { publicLinkHref } from '@/entities/catalog/lib/public-link';
import type { PublicBanner } from '@/shared/api/types/catalog';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';

export function BannerCard({ banner }: { banner: PublicBanner }) {
  const href = publicLinkHref(banner.link_id, banner.target_url);

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer sponsored"
      className="group block focus-visible:rounded-xl"
    >
      <Card className="overflow-hidden p-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-glow">
        {banner.image_url ? (
          <img
            src={banner.image_url}
            alt={banner.title}
            className="h-28 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-24 items-center justify-center bg-gradient-to-br from-primary/15 via-surface to-accent/10">
            <Megaphone className="size-8 text-primary/70" />
          </div>
        )}
        <div className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{banner.title}</p>
            <p className="text-xs text-muted-foreground">Партнёрское предложение</p>
          </div>
          <Badge variant="outline">Реклама</Badge>
        </div>
      </Card>
    </a>
  );
}
