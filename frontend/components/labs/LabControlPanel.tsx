import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";

export function LabControlPanel({ children, title = "Controls" }: { children: ReactNode; title?: string }) {
  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-white/10 bg-black/25 p-2.5 shadow-[0_0_22px_rgba(0,0,0,0.18)]">
      <div className="mb-2 flex shrink-0 items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-primary" />
        <h2 className="truncate font-display text-sm font-semibold">{title}</h2>
      </div>
      <div className="grid min-h-0 auto-rows-min gap-2 sm:grid-cols-2 xl:grid-cols-1">{children}</div>
    </section>
  );
}
