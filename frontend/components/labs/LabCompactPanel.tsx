"use client";

import { ReactNode, useState } from "react";
import { Activity, BookOpenCheck, CheckSquare, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

type LabPanelTab = "controls" | "telemetry" | "challenges" | "theory";

const tabs: { id: LabPanelTab; label: string; shortLabel: string; icon: ReactNode }[] = [
  { id: "controls", label: "Controls", shortLabel: "Ctrl", icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
  { id: "telemetry", label: "Telemetry", shortLabel: "Data", icon: <Activity className="h-3.5 w-3.5" /> },
  { id: "challenges", label: "Challenges", shortLabel: "Tasks", icon: <CheckSquare className="h-3.5 w-3.5" /> },
  { id: "theory", label: "Theory", shortLabel: "Info", icon: <BookOpenCheck className="h-3.5 w-3.5" /> },
];

export function LabCompactPanel({
  controls,
  telemetry,
  challenges,
  theory,
}: {
  controls: ReactNode;
  telemetry: ReactNode;
  challenges?: ReactNode;
  theory?: ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<LabPanelTab>("controls");
  const content = {
    controls,
    telemetry,
    challenges,
    theory,
  };

  return (
    <aside className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border border-white/10 bg-card/85 shadow-[0_0_28px_rgba(0,0,0,0.22)]">
      <div className="grid h-10 shrink-0 grid-cols-4 gap-1 border-b border-white/10 bg-black/35 p-1">
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          const disabled = !content[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              disabled={disabled}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex min-w-0 items-center justify-center gap-1 rounded-md px-1 text-[0.68rem] font-semibold text-muted-foreground transition disabled:cursor-not-allowed disabled:opacity-40",
                selected ? "bg-primary text-primary-foreground shadow-glow" : "hover:bg-white/10 hover:text-foreground",
              )}
              aria-pressed={selected}
            >
              {tab.icon}
              <span className="hidden truncate sm:inline xl:hidden 2xl:inline">{tab.label}</span>
              <span className="truncate sm:hidden xl:inline 2xl:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>
      <div className="min-h-0 flex-1 overflow-hidden p-2">
        <div className="h-full min-h-0 overflow-hidden">{content[activeTab]}</div>
      </div>
    </aside>
  );
}
