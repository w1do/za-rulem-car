import { env } from '@/shared/config/env';
import { apiRoutes } from '@/shared/config/routes';

export function publicLinkHref(
  linkId: number | undefined,
  targetUrl: string | null | undefined,
): string {
  if (linkId !== undefined) {
    return `${env.apiBaseUrl}${apiRoutes.publicLink(linkId)}`;
  }
  return targetUrl ?? '#';
}
