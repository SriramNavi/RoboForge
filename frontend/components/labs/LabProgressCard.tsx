import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Lab, LabProgressSummary } from "@/types";

export function LabProgressCard({ lab, progress }: { lab?: Lab; progress?: LabProgressSummary }) {
  const title = lab?.title ?? progress?.lab_title ?? "Interactive lab";
  const slug = lab?.slug ?? progress?.lab_slug ?? "inverse-kinematics-playground";
  const percentage = lab?.progress_percentage ?? progress?.progress_percentage ?? 0;
  const status = lab?.progress_status ?? progress?.status ?? "not_started";
  const cta = lab?.is_locked ? "Preview lab" : percentage ? "Continue" : "Start lab";
  return (
    <Card className="lab-panel">
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <FlaskConical className="mt-1 h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{title}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">{status.replace("_", " ")}</p>
            <div className="mt-4 h-2 rounded-full bg-white/10">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, percentage))}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{percentage}% complete</p>
            <Button asChild className="mt-4" size="sm">
              <Link href={`/labs/${slug}`}>{cta}</Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
