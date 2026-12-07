import { apiRequest } from '@/shared/api/client';
import type {
  NearbyPartnersQuery,
  NearbyPartnersResponse,
  PublicBannersQuery,
  PublicBannersResponse,
  PublicMeta,
} from '@/shared/api/types/catalog';
import { apiRoutes } from '@/shared/config/routes';

export function fetchPublicMeta(): Promise<PublicMeta> {
  return apiRequest<PublicMeta>(apiRoutes.publicMeta);
}

export function fetchNearbyPartners(query: NearbyPartnersQuery): Promise<NearbyPartnersResponse> {
  return apiRequest<NearbyPartnersResponse>(apiRoutes.publicPartnersNearby, {
    query: { lat: query.lat, lon: query.lon, radius_km: query.radius_km },
  });
}

export function fetchPublicBanners(query: PublicBannersQuery): Promise<PublicBannersResponse> {
  return apiRequest<PublicBannersResponse>(apiRoutes.publicBanners, {
    query: { placement: query.placement },
  });
}
