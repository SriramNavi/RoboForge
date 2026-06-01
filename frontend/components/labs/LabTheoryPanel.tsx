"use client";

import { ReactNode, useMemo, useState } from "react";
import { BookOpenCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";

function collectText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (node && typeof node === "object" && "props" in node) {
    const props = node.props as { children?: ReactNode };
    return collectText(props.children);
  }
  return "";
}

function summaryText(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= 220) return normalized;
  return `${normalized.slice(0, 217).trim()}...`;
}

export function LabTheoryPanel({ title = "Concept", children }: { title?: string; children: ReactNode }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const summary = useMemo(() => summaryText(collectText(children)), [children]);

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-white/10 bg-black/25 p-2.5">
      <div className="flex shrink-0 items-center gap-2">
        <BookOpenCheck className="h-4 w-4 text-primary" />
        <h2 className="truncate font-display text-sm font-semibold">{title}</h2>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">{summary}</p>
      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[0.68rem] text-muted-foreground sm:grid-cols-4 xl:grid-cols-2">
        {["Model", "Error", "Limits", "Feedback"].map((item) => (
          <span key={item} className="truncate rounded border border-white/10 bg-white/[0.04] px-2 py-1 text-center">
            {item}
          </span>
        ))}
      </div>
      <Button type="button" size="sm" variant="outline" className="mt-2 h-8 w-fit px-2" onClick={() => setDetailsOpen(true)}>
        View details
      </Button>
      {detailsOpen ? (
        <div className="fixed inset-0 z-[10010] grid place-items-center overflow-hidden bg-black/78 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="max-h-[calc(100dvh-48px)] w-full max-w-2xl overflow-hidden rounded-lg border border-primary/35 bg-[linear-gradient(180deg,rgba(15,23,42,0.98),rgba(3,7,18,0.98))] p-4 shadow-[0_0_44px_rgba(245,158,11,0.16)]">
            <div className="flex items-center justify-between gap-3">
              <h3 className="truncate font-display text-lg font-semibold">{title}</h3>
              <Button type="button" size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={() => setDetailsOpen(false)} aria-label="Close theory details">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-3 max-h-[calc(100dvh-136px)] overflow-hidden text-sm leading-6 text-muted-foreground">
              {children}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
