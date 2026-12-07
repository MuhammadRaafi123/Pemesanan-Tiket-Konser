import { getProfile as getAccountProfile, updateProfile as saveAccountProfile } from "@/features/auth/api";
import type { UserProfile } from "./types";

function toUserProfile(user: Awaited<ReturnType<typeof getAccountProfile>>, current?: UserProfile): UserProfile {
  return {
    ...current,
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    role: user.role,
    favorite_genre: user.favorite_genre || "",
    joined_date: user.created_at || current?.joined_date || "",
    tickets_count: user.tickets_count ?? current?.tickets_count ?? 0,
    orders_count: user.orders_count ?? current?.orders_count ?? 0,
  };
}

export async function fetchProfile(): Promise<UserProfile> {
  const user = await getAccountProfile();
  return toUserProfile(user);
}

export async function updateProfile(data: Partial<UserProfile>): Promise<UserProfile> {
  const current = await fetchProfile();
  const user = await saveAccountProfile({
    name: data.name ?? current.name,
    email: data.email ?? current.email,
    phone: data.phone ?? current.phone,
    favorite_genre: data.favorite_genre ?? current.favorite_genre,
  });
  return toUserProfile(user, current);
}
