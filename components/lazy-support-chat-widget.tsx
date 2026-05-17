"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const SupportChatWidget = dynamic(
  () => import("@/components/support-chat-widget").then((mod) => mod.SupportChatWidget),
  { ssr: false },
);

function onIdle(callback: () => void) {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(callback, { timeout: 1200 });
    return () => window.cancelIdleCallback(id);
  }

  const id = globalThis.setTimeout(callback, 700);
  return () => globalThis.clearTimeout(id);
}

export function LazySupportChatWidget() {
  const [ready, setReady] = useState(false);

  useEffect(() => onIdle(() => setReady(true)), []);

  return ready ? <SupportChatWidget /> : null;
}
