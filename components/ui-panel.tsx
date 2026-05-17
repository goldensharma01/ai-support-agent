import type { ReactNode } from "react";
import { uiPanel, uiPanelGlow } from "@/lib/ui";

type Props = {
  children: ReactNode;
  /** Extra classes on outer section (e.g. `!p-0`). */
  className?: string;
};

/** Glass-style card with subtle emerald glow. */
export function UiPanel({ children, className = "" }: Props) {
  return (
    <section className={`${uiPanel} ${className}`.trim()}>
      <div className={uiPanelGlow} aria-hidden />
      <div className="relative">{children}</div>
    </section>
  );
}
