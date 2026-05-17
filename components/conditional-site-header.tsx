"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/site-header";

/** Admin uses its own chrome; marketing pages keep the global header. */
export function ConditionalSiteHeader() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  return <SiteHeader />;
}

export function ConditionalSiteFooter({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  return children;
}
