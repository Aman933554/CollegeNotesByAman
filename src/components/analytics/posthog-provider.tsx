"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import posthog from "posthog-js";
import { ShieldCheck, X } from "lucide-react";

const CONSENT_KEY = "studyverse_analytics_consent";
type ConsentChoice = "pending" | "accepted" | "declined" | "hidden";

let posthogInitialized = false;

function sanitizeProperties(props?: Record<string, unknown>): Record<string, unknown> {
  if (!props) return {};
  const blocked = new Set(["email", "password", "token", "secret", "key", "phone", "enrollment_number"]);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) {
    if (!blocked.has(k.toLowerCase()) && v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export function trackProductEvent(eventName: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    const consent = window.localStorage.getItem(CONSENT_KEY);
    if (consent !== "accepted" || navigator.doNotTrack === "1") return;
    if (posthogInitialized) {
      posthog.capture(eventName, sanitizeProperties(properties));
    }
  } catch {
    // Ignore storage/analytics errors
  }
}

export function AnalyticsAndPresenceProvider() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<ConsentChoice>("hidden");
  const lastTrackedPath = useRef<string | null>(null);

  const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      if (navigator.doNotTrack === "1") {
        setConsent("declined");
        return;
      }
      const stored = window.localStorage.getItem(CONSENT_KEY);
      if (stored === "accepted" || stored === "declined") {
        setConsent(stored);
      } else {
        setConsent("pending");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (consent !== "accepted" || !posthogKey || posthogInitialized) return;
    if (typeof navigator !== "undefined" && navigator.doNotTrack === "1") return;

    posthog.init(posthogKey, {
      api_host: posthogHost,
      capture_pageview: false,
      autocapture: false,
      respect_dnt: true,
      mask_all_text: true,
      mask_all_element_attributes: true,
      persistence: "localStorage",
    });
    posthogInitialized = true;
  }, [consent, posthogKey, posthogHost]);

  useEffect(() => {
    if (!pathname) return;
    if (lastTrackedPath.current !== pathname) {
      lastTrackedPath.current = pathname;
      trackProductEvent("$pageview", { page_path: pathname });
    }

    // Authenticated online presence heartbeat (safe no-op for guests)
    const sendHeartbeat = () => {
      fetch("/api/analytics/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPage: pathname }),
      }).catch(() => {});
    };

    sendHeartbeat();
    const timer = window.setInterval(sendHeartbeat, 60_000);
    return () => window.clearInterval(timer);
  }, [pathname]);

  const handleConsent = (choice: "accepted" | "declined") => {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // Ignore storage error
    }
    setConsent(choice);
    if (choice === "declined" && posthogInitialized) {
      posthog.opt_out_capturing();
    } else if (choice === "accepted" && posthogKey && !posthogInitialized) {
      posthog.init(posthogKey, {
        api_host: posthogHost,
        capture_pageview: false,
        autocapture: false,
        respect_dnt: true,
        mask_all_text: true,
        mask_all_element_attributes: true,
      });
      posthogInitialized = true;
      posthog.capture("$pageview", { page_path: pathname || "/" });
    }
  };

  if (consent !== "pending") return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 max-w-sm rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-2xl backdrop-blur-xl dark:border-slate-800 dark:bg-[#0B1226]/95 lg:bottom-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-500" />
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              Privacy-Conscious Analytics
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
              Allow anonymous feature usage analytics (PostHog, masked text, respects DNT) to help improve STUDYVERSE study tools?
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Dismiss analytics prompt"
          onClick={() => handleConsent("declined")}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => handleConsent("declined")}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => handleConsent("accepted")}
          className="rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-95"
        >
          Accept Analytics
        </button>
      </div>
    </div>
  );
}
