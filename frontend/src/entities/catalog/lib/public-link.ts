import { env } from '@/shared/config/env';
import { apiRoutes } from '@/shared/config/routes';

export function publicLinkHref(
  linkId: number | null | undefined,
  targetUrl: string | null | undefined,
): string {
  if (linkId !== undefined && linkId !== null) {
    return `${env.apiBaseUrl}${apiRoutes.publicLink(linkId)}`;
  }
  return targetUrl ?? '#';
}
