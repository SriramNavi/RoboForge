import type { ReactNode } from "react";

export function LabSimulatorPanel({ children }: { children: ReactNode }) {
  return (
    <section className="relative h-full min-h-0 min-w-0 overflow-hidden rounded-lg border border-white/10 bg-black/50 shadow-[0_0_38px_rgba(0,0,0,0.28)]">
      <div className="absolute inset-0 grid-surface opacity-40" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      <div className="relative h-full min-h-0 min-w-0 p-2 sm:p-3">{children}</div>
    </section>
  );
}
