import { Timer } from "lucide-react";
import { formatLabTimer } from "@/lib/labAccess";

export function LabPreviewTimer({
  remainingSeconds,
  durationSeconds,
  compact = false,
}: {
  remainingSeconds: number;
  durationSeconds: number;
  compact?: boolean;
}) {
  const warning = remainingSeconds <= 30;
  const expired = remainingSeconds <= 0;
  const progress = Math.max(0, Math.min(100, (remainingSeconds / Math.max(1, durationSeconds)) * 100));

  return (
    <div
      className={`${compact ? "min-w-[5.7rem] px-2 py-1" : "min-w-[12rem] px-3 py-2"} rounded-lg border bg-black/45 shadow-[0_0_22px_rgba(0,0,0,0.34)] ${
        expired
          ? "border-red-300/40 text-red-200"
          : warning
            ? "animate-pulse border-orange-300/50 text-orange-200"
            : "border-white/10 text-foreground"
      }`}
      role="timer"
      aria-live={warning ? "assertive" : "polite"}
    >
      <div className={`flex items-center justify-between ${compact ? "gap-1.5" : "gap-3"}`}>
        {compact ? (
          <Timer className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        ) : (
          <span className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
            <Timer className="h-3.5 w-3.5 text-primary" />
            Preview time
          </span>
        )}
        <span className="font-mono text-sm font-semibold leading-none">{formatLabTimer(remainingSeconds)}</span>
      </div>
      <div className={`${compact ? "mt-1 h-1" : "mt-2 h-1.5"} overflow-hidden rounded-full bg-white/10`}>
        <div
          className={`h-full rounded-full transition-all ${warning ? "bg-orange-400" : "bg-primary"}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
