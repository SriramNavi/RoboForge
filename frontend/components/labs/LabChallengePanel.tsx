"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { useMemo, useState } from "react";
import type { LabChallenge } from "@/types";

export function LabChallengePanel({
  challenges,
  completedIds,
  onToggle,
}: {
  challenges: LabChallenge[];
  completedIds: number[];
  onToggle?: (challengeId: number) => void;
}) {
  const completed = new Set(completedIds);
  const [selectedId, setSelectedId] = useState<number | null>(challenges[0]?.id ?? null);
  const selectedChallenge = useMemo(
    () => challenges.find((challenge) => challenge.id === selectedId) ?? challenges[0],
    [challenges, selectedId],
  );

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-white/10 bg-black/25 p-2.5">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="truncate font-display text-sm font-semibold">Challenge checklist</h2>
        <span className="shrink-0 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[0.65rem] text-muted-foreground">
          {completedIds.length}/{challenges.length}
        </span>
      </div>
      <div className="mt-2 grid min-h-0 auto-rows-min gap-1.5">
        {challenges.map((challenge) => {
          const done = completed.has(challenge.id);
          const selected = selectedChallenge?.id === challenge.id;
          return (
            <button
              type="button"
              key={challenge.id}
              onClick={() => {
                setSelectedId(challenge.id);
                onToggle?.(challenge.id);
              }}
              className={`flex min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-left transition hover:border-primary/40 ${
                selected ? "border-primary/45 bg-primary/10" : "border-white/10 bg-black/25"
              }`}
            >
              {done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" /> : <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />}
              <span className="truncate text-xs font-semibold">{challenge.title}</span>
            </button>
          );
        })}
      </div>
      {selectedChallenge ? (
        <div className="mt-2 min-h-0 rounded-md border border-white/10 bg-white/[0.035] p-2 text-xs leading-5 text-muted-foreground">
          <p className="line-clamp-3">{selectedChallenge.description}</p>
        </div>
      ) : null}
    </section>
  );
}
