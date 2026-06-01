"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, FlaskConical } from "lucide-react";
import { LabProgressCard } from "@/components/labs/LabProgressCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { toast } from "@/lib/toast";
import type { Lab, LabProgressSummary } from "@/types";

export default function DashboardLabsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [labs, setLabs] = useState<Lab[]>([]);
  const [progress, setProgress] = useState<LabProgressSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login?next=/dashboard/labs");
  }, [authLoading, router, user]);

  useEffect(() => {
    async function load() {
      if (!user) return;
      try {
        const [labData, progressData] = await Promise.all([api.labs(), api.myLabProgress()]);
        setLabs(labData);
        setProgress(progressData);
      } catch (error) {
        toast({ title: "Could not load lab progress", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [user]);

  const completed = progress.filter((item) => item.status === "completed").length;
  const inProgress = progress.filter((item) => item.status === "in_progress").length;
  const continueLab = progress.find((item) => item.status === "in_progress") ?? progress[0];
  const suggested = labs.find((lab) => !progress.some((item) => item.lab_id === lab.id)) ?? labs[0];

  const progressByLabId = useMemo(() => new Map(progress.map((item) => [item.lab_id, item])), [progress]);

  if (authLoading || loading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading labs...</section>;
  if (!user) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_18%_0%,rgba(245,158,11,0.18),transparent_24rem),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-6 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Dashboard</p>
        <h1 className="mt-3 font-display text-4xl font-semibold">Interactive Labs</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">Continue browser-based robotics experiments, save simulator state, and finish challenge checklists.</p>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-4">
        <Stat label="Started" value={progress.length} />
        <Stat label="In progress" value={inProgress} />
        <Stat label="Completed" value={completed} />
        <Stat label="Available" value={labs.length} />
      </div>
      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="mb-4 font-display text-2xl font-semibold">Lab progress cards</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {labs.map((lab) => <LabProgressCard key={lab.id} lab={{ ...lab, progress_percentage: progressByLabId.get(lab.id)?.progress_percentage ?? lab.progress_percentage, progress_status: progressByLabId.get(lab.id)?.status ?? lab.progress_status }} />)}
          </div>
        </div>
        <aside className="grid gap-5 self-start">
          <Card className="recommended-card">
            <CardContent className="p-5">
              <FlaskConical className="h-6 w-6 text-primary" />
              <h2 className="mt-4 font-display text-xl font-semibold">Continue Lab</h2>
              {continueLab ? (
                <>
                  <p className="mt-2 text-sm text-muted-foreground">{continueLab.lab_title}</p>
                  <Button asChild className="mt-5">
                    <Link href={`/labs/${continueLab.lab_slug}`}>
                      Continue
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">Start a timed preview or unlock a course lab to build progress here.</p>
              )}
            </CardContent>
          </Card>
          {suggested ? (
            <Card className="lab-panel">
              <CardContent className="p-5">
                <h2 className="font-display text-xl font-semibold">Suggested next lab</h2>
                <p className="mt-2 text-sm text-muted-foreground">{suggested.title}</p>
                <Button asChild variant="outline" className="mt-5">
                  <Link href={`/labs/${suggested.slug}`}>Open lab</Link>
                </Button>
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="lab-panel">
      <CardContent className="p-5">
        <p className="text-3xl font-semibold text-primary">{value}</p>
        <p className="mt-1 text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
