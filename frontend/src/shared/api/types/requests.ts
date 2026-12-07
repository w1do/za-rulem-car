import type { EntityId, IsoDateTime, MoneyMinor } from '@/shared/api/types/common';

export interface PublicRequestItem {
  id: EntityId;
  service_type: string;
  lat: number;
  lon: number;
  urgency: string;
  status: string;
  created_at: IsoDateTime;
  responses_count: number;
}

export interface PublicRequestsQuery {
  bbox: string;
  service_type?: string;
  status?: string;
}

export interface PublicRequestsResponse {
  items: PublicRequestItem[];
  total: number;
}

export interface CreateRequestPayload {
  service_type: string;
  lat: number;
  lon: number;
  contact_name: string;
  contact_phone: string;
  contact_email?: string;
  comment?: string;
  urgency: string;
}

export interface MyRequest extends PublicRequestItem {
  contact_name?: string;
  contact_phone?: string;
  contact_email?: string;
  comment?: string;
  urgency_price_minor?: MoneyMinor;
  payment_status?: string;
  moderation_reason?: string | null;
  updated_at?: IsoDateTime;
}

export interface MyRequestsResponse {
  items: MyRequest[];
  total: number;
}

export interface MyRequestResponse {
  id: EntityId;
  status: string;
}

export interface RequestResponseItem {
  id: EntityId;
  request_id: EntityId;
  executor_id?: EntityId;
  executor_name: string;
  message?: string | null;
  price_minor: MoneyMinor;
  status: string;
  created_at: IsoDateTime;
}

export interface RequestResponsesResponse {
  items: RequestResponseItem[];
  total: number;
}

export interface ExecutorRequestItem extends PublicRequestItem {
  contact_name?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  comment?: string | null;
  urgency_price_minor?: MoneyMinor;
  is_masked: boolean;
  my_response_id?: EntityId | null;
  my_response_price_minor?: MoneyMinor | null;
}

export interface ExecutorRequestsQuery {
  bbox?: string;
  service_type?: string;
}

export interface ExecutorRequestsResponse {
  items: ExecutorRequestItem[];
  total: number;
}

export interface CreateResponsePayload {
  message: string;
  price_minor: MoneyMinor;
}

export interface CreateDisputePayload {
  reason: string;
  comment?: string;
}

export interface PaymentRedirect {
  payment_id: string;
  payment_url: string;
}
