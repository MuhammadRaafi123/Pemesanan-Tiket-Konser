"use client";

import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { ToastProvider } from "@/components/shared/ToastProvider";
import { PageTransition } from "@/components/shared/PageTransition";
import { useAuthStore } from "@/stores/authStore";
import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { User } from "@/features/auth/types";

interface ProvidersProps {
  children: React.ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const token = useAuthStore((state) => state.token);
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    if (!token) return;

    let active = true;
    const syncUserFromDatabase = async () => {
      try {
        const response = await api.get<ApiResponse<User>>("/auth/profile");
        if (active && response.data.data) setUser(response.data.data);
      } catch {
        // The API interceptor handles expired sessions; transient network
        // errors should not block the page from opening.
      }
    };

    void syncUserFromDatabase();
    window.addEventListener("focus", syncUserFromDatabase);
    return () => {
      active = false;
      window.removeEventListener("focus", syncUserFromDatabase);
    };
  }, [token, setUser]);

  useEffect(() => {
    // Scroll-reveal styles stay disabled until hydration so server-rendered
    // markup is always readable, even before React boots.
    document.documentElement.classList.add("js-ready");
    return () => document.documentElement.classList.remove("js-ready");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <PageTransition>{children}</PageTransition>
      </ToastProvider>
    </QueryClientProvider>
  );
}
