import { Outlet } from 'react-router-dom';

import { PublicHeader } from '@/widgets/public-header/ui/public-header';
import { SiteFooter } from '@/widgets/site-footer/ui/site-footer';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
