"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { hasAdminAccess } from "@/features/auth/types";

export function GuestOnly({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const hydrated = useAuthStore((state) => state.hydrated);

  useEffect(() => {
    if (hydrated && user) {
      router.replace(hasAdminAccess(user.role) ? "/admin" : "/home");
    }
  }, [hydrated, router, user]);

  if (user) return null;
  return children;
}

export default GuestOnly;
