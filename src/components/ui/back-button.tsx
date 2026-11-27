"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function BackButton({
  fallbackHref = "/",
  label = "Back",
  className,
}: {
  fallbackHref?: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window === "undefined") {
      router.push(fallbackHref);
      return;
    }

    const current = `${window.location.pathname}${window.location.search}`;

    try {
      const raw = window.sessionStorage.getItem("studyverse_nav_stack");
      const stack: string[] = raw ? JSON.parse(raw) : [];
      while (stack.length > 0 && stack[stack.length - 1] === current) {
        stack.pop();
      }
      const prevRoute = stack.pop();
      window.sessionStorage.setItem("studyverse_nav_stack", JSON.stringify(stack));
      if (prevRoute && prevRoute !== current) {
        router.push(prevRoute);
        return;
      }
    } catch {
      // Ignore sessionStorage errors and fall through
    }

    try {
      if (document.referrer) {
        const refUrl = new URL(document.referrer);
        const refTarget = `${refUrl.pathname}${refUrl.search}`;
        if (refUrl.origin === window.location.origin && refTarget !== current) {
          router.push(refTarget);
          return;
        }
      }
    } catch {
      // Ignore invalid referrer URL
    }

    router.push(fallbackHref);
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back to previous page"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/70 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-500/50 hover:text-blue-600 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:text-blue-400 cursor-pointer",
        className
      )}
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}
