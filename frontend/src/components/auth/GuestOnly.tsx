"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

export function GuestOnly({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const hydrated = useAuthStore((state) => state.hydrated);

  useEffect(() => {
    if (hydrated && user) {
      router.replace(user.role === "admin" ? "/admin" : "/home");
    }
  }, [hydrated, router, user]);

  if (user) return null;
  return children;
}

export default GuestOnly;
