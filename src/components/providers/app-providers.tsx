"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./theme-provider";
import { ToastProvider } from "./toast-provider";
import { AnalyticsAndPresenceProvider } from "@/components/analytics/posthog-provider";

const NAV_STACK_KEY = "studyverse_nav_stack";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const current = `${window.location.pathname}${window.location.search}`;
      const raw = window.sessionStorage.getItem(NAV_STACK_KEY);
      const stack: string[] = raw ? JSON.parse(raw) : [];
      if (stack[stack.length - 1] !== current) {
        stack.push(current);
        window.sessionStorage.setItem(NAV_STACK_KEY, JSON.stringify(stack.slice(-20)));
      }
    } catch {
      // Ignore sessionStorage restrictions
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore service worker registration errors in unsupported environments
      });
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          {children}
          <AnalyticsAndPresenceProvider />
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
