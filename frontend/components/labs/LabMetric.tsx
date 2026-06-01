export function LabMetric({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "good" | "warn" | "blue" }) {
  const color = tone === "good" ? "text-emerald-300" : tone === "warn" ? "text-orange-300" : tone === "blue" ? "text-sky-200" : "text-primary";
  return (
    <div className="min-w-0 rounded-md border border-white/10 bg-black/30 p-2">
      <p className="truncate text-[0.62rem] uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
      <p className={`mt-0.5 truncate font-mono text-xs font-semibold sm:text-sm ${color}`}>{value}</p>
    </div>
  );
}
