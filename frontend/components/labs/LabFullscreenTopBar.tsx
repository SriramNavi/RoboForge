"use client";

import { LogOut, Maximize2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LabPreviewTimer } from "@/components/labs/LabPreviewTimer";
import { formatPreviewDuration, labAccessLabel } from "@/lib/labAccess";
import type { Lab } from "@/types";

export function LabFullscreenTopBar({
  lab,
  isAuthenticated,
  fullAccess,
  durationSeconds,
  remainingSeconds,
  paused,
  expired,
  compact,
  onExit,
}: {
  lab: Lab;
  isAuthenticated: boolean;
  fullAccess: boolean;
  durationSeconds: number;
  remainingSeconds: number;
  paused: boolean;
  expired: boolean;
  compact: boolean;
  onExit: () => void;
}) {
  return (
    <header
      className={`flex shrink-0 items-center justify-between gap-2 overflow-hidden border-b border-white/10 bg-black/65 px-2 shadow-[0_8px_26px_rgba(0,0,0,0.28)] backdrop-blur sm:px-3 lg:px-4 ${
        compact ? "h-14" : "h-16"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2 text-[0.62rem] uppercase tracking-[0.14em] text-primary">
          <Maximize2 className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden shrink-0 sm:inline">RoboForge Labs</span>
          <span className="shrink-0 sm:hidden">Labs</span>
          <span className="hidden shrink-0 text-muted-foreground lg:inline">|</span>
          <span className="hidden truncate normal-case tracking-normal text-muted-foreground lg:inline">
            {formatPreviewDuration(durationSeconds)}
          </span>
        </div>
        <h1 className={`truncate font-display font-semibold leading-tight ${compact ? "text-sm sm:text-base" : "text-base sm:text-lg"}`}>
          {lab.title}
        </h1>
      </div>

      <div className="flex min-w-0 shrink-0 items-center justify-end gap-1.5 sm:gap-2">
        <span
          className={`hidden max-w-40 truncate rounded-md border px-2 py-1 text-[0.68rem] font-semibold sm:inline-flex ${
            fullAccess ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-200" : "border-primary/40 bg-primary/10 text-primary"
          }`}
        >
          {labAccessLabel(lab, isAuthenticated)}
        </span>
        {!fullAccess ? <LabPreviewTimer remainingSeconds={remainingSeconds} durationSeconds={durationSeconds} compact={compact} /> : null}
        {paused && !expired ? (
          <span className="hidden rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-xs text-muted-foreground md:inline-flex">
            Paused
          </span>
        ) : null}
        {isAuthenticated ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.dispatchEvent(new CustomEvent("roboforge:save-lab-progress"))}
            className="hidden h-8 border-white/10 px-2 md:inline-flex"
            aria-label="Save lab progress"
          >
            <Save className="h-4 w-4" />
            <span className="hidden xl:inline">Save progress</span>
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onExit}
          className="h-8 border-primary/40 px-2 text-primary hover:bg-primary hover:text-primary-foreground sm:px-3"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Exit Lab</span>
          <span className="sm:hidden">Exit</span>
        </Button>
      </div>
    </header>
  );
}
