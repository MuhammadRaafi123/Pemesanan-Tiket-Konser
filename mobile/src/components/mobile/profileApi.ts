import { apiGet, apiPatch, type AuthUser } from './api';

export type CustomerProfile = AuthUser & {
  created_at?: string;
  tickets_count?: number;
  orders_count?: number;
};

export function fetchCustomerProfile() {
  return apiGet<CustomerProfile>('/auth/profile');
}

export function updateCustomerProfile(payload: {
  name: string;
  email: string;
  phone: string;
  favorite_genre: string;
}) {
  return apiPatch<CustomerProfile>('/auth/profile', payload);
}

export function changeCustomerPassword(payload: {
  current_password: string;
  new_password: string;
}) {
  return apiPatch<unknown>('/auth/change-password', payload);
}
