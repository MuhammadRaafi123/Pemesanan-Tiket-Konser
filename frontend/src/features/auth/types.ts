export type UserRole =
  | "customer"
  | "staff"
  | "admin"
  | "super_admin";

export function hasAdminAccess(role: UserRole): boolean {
  return role === "staff" || role === "admin" || role === "super_admin";
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  created_at?: string;
  favorite_genre?: string | null;
  tickets_count?: number;
  orders_count?: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}
