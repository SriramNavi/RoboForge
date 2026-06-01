import { Activity } from "lucide-react";
import { LabMetric } from "@/components/labs/LabMetric";

export function LabTelemetryCard({
  title = "Telemetry",
  metrics,
}: {
  title?: string;
  metrics: { label: string; value: string; tone?: "default" | "good" | "warn" | "blue" }[];
}) {
  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-white/10 bg-black/25 p-2.5">
      <div className="mb-2 flex shrink-0 items-center gap-2">
        <Activity className="h-4 w-4 text-primary" />
        <h2 className="truncate font-display text-sm font-semibold">{title}</h2>
      </div>
      <div className="grid min-h-0 grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2">
        {metrics.map((metric) => (
          <LabMetric key={metric.label} {...metric} />
        ))}
      </div>
    </section>
  );
}
