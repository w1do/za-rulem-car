import type { EntityId, IsoDateTime, MoneyMinor } from '@/shared/api/types/common';

export interface PublicMetaOption {
  code: string;
  label: string;
}

export interface PublicMeta {
  service_types: PublicMetaOption[];
  urgency_levels: PublicMetaOption[];
  cities: PublicMetaOption[];
}

export interface NearbyPartner {
  id: EntityId;
  name: string;
  category: string;
  address: string;
  distance_km: number;
  is_ad: boolean;
}

export interface NearbyPartnersQuery {
  lat: number;
  lon: number;
  radius_km?: number;
}

export interface NearbyPartnersResponse {
  items: NearbyPartner[];
  total?: number;
}

export interface PublicBanner {
  id: EntityId;
  title: string;
  image_url?: string | null;
  target_url?: string | null;
  placement: string;
  starts_at?: IsoDateTime;
  ends_at?: IsoDateTime;
  is_ad?: boolean;
  link_id?: EntityId;
}

export interface PublicBannersQuery {
  placement: string;
}

export interface PublicBannersResponse {
  items: PublicBanner[];
}

export interface BillingPlan {
  code: string;
  name: string;
  price_minor: MoneyMinor;
  interval: string;
  description?: string | null;
  features?: string[];
  is_active?: boolean;
}

export interface BillingPlansResponse {
  items: BillingPlan[];
}

export interface SubscriptionCheckoutPayload {
  plan_code: string;
}

export interface SubscriptionCheckoutResponse {
  payment_id: string;
  payment_url: string;
}
