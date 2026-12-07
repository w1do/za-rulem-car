import { usePublicBanners } from '@/entities/catalog/model/use-public-banners';
import { AffiliateLinkCard } from '@/entities/catalog/ui/affiliate-link-card';
import { BannerCard } from '@/entities/catalog/ui/banner-card';
import { SkeletonCard } from '@/shared/ui/skeleton-card';

export function PromoBanners() {
  const homeBanners = usePublicBanners({ placement: 'home' });
  const affiliateBanners = usePublicBanners({ placement: 'affiliate' });

  const banners = homeBanners.data?.items ?? [];
  const affiliateLinks = affiliateBanners.data?.items ?? [];
  const isLoading = homeBanners.isPending || affiliateBanners.isPending;

  if (isLoading) {
    return (
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </section>
    );
  }

  if (banners.length === 0 && affiliateLinks.length === 0) {
    return null;
  }

  return (
    <section className="animate-slide-up space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">Предложения партнёров</h2>
        <p className="text-sm text-muted-foreground">
          Рекламные материалы и партнёрские ссылки. Показ оплачен партнёрами.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {banners.map((banner) => (
          <BannerCard key={banner.id} banner={banner} />
        ))}

        {affiliateLinks.length > 0 ? (
          <div className="glass space-y-2 rounded-xl p-4 md:col-span-2 lg:col-span-1">
            <p className="text-sm font-semibold">Партнёрские ссылки</p>
            <div className="space-y-2">
              {affiliateLinks.map((link) => (
                <AffiliateLinkCard key={link.id} banner={link} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
