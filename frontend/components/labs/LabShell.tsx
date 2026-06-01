import type { ReactNode } from "react";
import { LabCompactPanel } from "@/components/labs/LabCompactPanel";

export function LabShell({
  simulator,
  controls,
  telemetry,
  challenges,
  theory,
}: {
  simulator: ReactNode;
  controls: ReactNode;
  telemetry: ReactNode;
  challenges?: ReactNode;
  theory?: ReactNode;
}) {
  return (
    <div className="h-full min-h-0 w-full overflow-hidden p-2 sm:p-3">
      <div className="grid h-full min-h-0 min-w-0 grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(12rem,34dvh)] gap-2 overflow-hidden xl:grid-cols-[minmax(0,1fr)_minmax(18rem,24vw)] xl:grid-rows-1 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-h-0 min-w-0 overflow-hidden">{simulator}</div>
        <div className="min-h-0 min-w-0 overflow-hidden">
          <LabCompactPanel controls={controls} telemetry={telemetry} challenges={challenges} theory={theory} />
        </div>
      </div>
    </div>
  );
}
