import Link from "next/link";
import { Clock, Lock, Play, Route, ShieldCheck, Sparkles } from "lucide-react";
import { LabAccessBadge } from "@/components/labs/LabAccessBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPreviewDuration, labPreviewDuration } from "@/lib/labAccess";
import type { Lab } from "@/types";

export function LabHeader({ lab, userLoggedIn = false }: { lab: Lab; userLoggedIn?: boolean }) {
  return (
    <header className="rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_20%_0%,rgba(245,158,11,0.18),transparent_22rem),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-6 shadow-[0_0_44px_rgba(0,0,0,0.28)] sm:p-8">
      <div className="flex flex-wrap gap-2">
        <LabAccessBadge lab={lab} userLoggedIn={userLoggedIn} />
        <Badge variant="blue">{lab.category}</Badge>
        <Badge variant="outline">{lab.difficulty}</Badge>
        <Badge variant="outline">{lab.estimated_minutes} min</Badge>
        <Badge variant="outline">{formatPreviewDuration(labPreviewDuration(lab))}</Badge>
        <Badge variant="outline">Browser lab</Badge>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Interactive Robotics Labs</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-normal text-balance md:text-5xl">{lab.title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground md:text-lg">{lab.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {lab.linked_course_slug ? (
            <Button asChild variant="outline">
              <Link href={`/courses/${lab.linked_course_slug}`}>
                <Route className="h-4 w-4" />
                Related course
              </Link>
            </Button>
          ) : null}
          <Button asChild>
            <Link href="/labs">
              <Play className="h-4 w-4" />
              All labs
            </Link>
          </Button>
        </div>
      </div>
      <div className="mt-5 grid gap-3 text-sm text-muted-foreground sm:grid-cols-4">
        <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> interactive</span>
        <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> physics-lite</span>
        <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> telemetry</span>
        <span className="flex items-center gap-2"><Lock className="h-4 w-4 text-primary" /> access-aware</span>
      </div>
    </header>
  );
}
