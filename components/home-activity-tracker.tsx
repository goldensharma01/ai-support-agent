"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const LS_VISITOR = "support-visitor-id";

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(LS_VISITOR);
    if (existing?.trim()) return existing.trim();
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `v-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(LS_VISITOR, id);
    return id;
  } catch {
    return `v-${Date.now()}`;
  }
}

/** Records homepage visits for admin analytics. */
export function HomeActivityTracker() {
  const pathname = usePathname();
  const sent = useRef(false);

  useEffect(() => {
    if (pathname !== "/" && pathname !== "") return;
    if (sent.current) return;
    sent.current = true;

    const sendVisit = () => {
      const visitorId = getOrCreateVisitorId();
      void fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType: "page_visit", visitorId, pagePath: "/" }),
      }).catch(() => {
        /* non-blocking */
      });
    };

    if ("requestIdleCallback" in window) {
      const idleId = window.requestIdleCallback(sendVisit, { timeout: 1800 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timeoutId = globalThis.setTimeout(sendVisit, 900);
    return () => globalThis.clearTimeout(timeoutId);
  }, [pathname]);

  return null;
}

export { getOrCreateVisitorId, LS_VISITOR };
