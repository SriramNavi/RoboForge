import Link from "next/link";
import { ArrowRight, Clock, Lock, Route } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LabAccessBadge } from "@/components/labs/LabAccessBadge";
import { formatPreviewDuration, hasFullLabAccess, labAccessCopy, labPrimaryCta, labPreviewDuration } from "@/lib/labAccess";
import type { Lab } from "@/types";

export function LabCard({ lab, userLoggedIn }: { lab: Lab; userLoggedIn: boolean }) {
  const fullAccess = hasFullLabAccess(lab);
  const cta = labPrimaryCta(lab, userLoggedIn);
  const href = fullAccess ? `/labs/${lab.slug}?mode=run` : `/labs/${lab.slug}?mode=run`;

  return (
    <Card className={fullAccess ? "course-card-motion overflow-hidden" : "recommended-card overflow-hidden"}>
      <CardContent className="relative z-10 flex h-full flex-col p-5">
        <div className="flex flex-wrap gap-2">
          <LabAccessBadge lab={lab} userLoggedIn={userLoggedIn} />
          <Badge variant="blue">{lab.category}</Badge>
        </div>
        <h2 className="mt-5 font-display text-xl font-semibold">{lab.title}</h2>
        <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">{lab.short_description}</p>
        <div className="mt-5 grid gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-primary" />
            {lab.difficulty} · {lab.estimated_minutes} min
          </span>
          <span>{fullAccess ? "Unlimited Access" : formatPreviewDuration(labPreviewDuration(lab))}</span>
          <span className="flex items-center gap-2">
            <Route className="h-3.5 w-3.5 text-primary" />
            {lab.linked_course_title ?? "RoboForge course lab"}
          </span>
          <span>{lab.progress_percentage ? `${lab.progress_percentage}% complete` : labAccessCopy(lab)}</span>
        </div>
        <div className="mt-4 h-2 rounded-full bg-white/10">
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, lab.progress_percentage))}%` }} />
        </div>
        <div className="mt-5 grid gap-2">
          <Button asChild>
            <Link href={href}>
              {fullAccess ? <ArrowRight className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {cta}
            </Link>
          </Button>
          {!fullAccess && userLoggedIn && lab.linked_course_slug ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/courses/${lab.linked_course_slug}`}>Unlock Full Access</Link>
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
