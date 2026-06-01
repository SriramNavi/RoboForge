"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Lock, Play, Route } from "lucide-react";
import { LabAccessLock } from "@/components/labs/LabAccessLock";
import { LabFullscreenShell } from "@/components/labs/LabFullscreenShell";
import { LabHeader } from "@/components/labs/LabHeader";
import type { SimulatorProps } from "@/components/labs/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { canPreviewLab, formatPreviewDuration, hasFullLabAccess, labPreviewDuration, labPrimaryCta } from "@/lib/labAccess";
import { toast } from "@/lib/toast";
import type { Lab, LabProgress } from "@/types";

const IKPlayground = dynamic(() => import("@/components/labs/simulators/IKPlayground"), { ssr: false, loading: () => <LabLoading /> });
const PIDTuningLab = dynamic(() => import("@/components/labs/simulators/PIDTuningLab"), { ssr: false, loading: () => <LabLoading /> });
const TrajectoryTrackingLab = dynamic(() => import("@/components/labs/simulators/TrajectoryTrackingLab"), { ssr: false, loading: () => <LabLoading /> });
const DifferentialDriveLab = dynamic(() => import("@/components/labs/simulators/DifferentialDriveLab"), { ssr: false, loading: () => <LabLoading /> });

type LabRunState = "idle" | "starting" | "running_preview" | "running_unlocked" | "paused" | "expired" | "completed";

export default function LabDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const [lab, setLab] = useState<Lab | null>(null);
  const [progress, setProgress] = useState<LabProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [runMode, setRunMode] = useState(false);
  const [runState, setRunState] = useState<LabRunState>("idle");
  const openedFromQuery = useRef(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const labData = await api.lab(params.slug);
        setLab(labData);
        if (user && hasFullLabAccess(labData)) {
          setProgress(await api.labProgress(params.slug).catch(() => null));
        } else {
          setProgress(null);
        }
      } catch (error) {
        toast({ title: "Could not load lab", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    if (!authLoading) void load();
  }, [authLoading, params.slug, user]);

  const Simulator = useMemo(() => {
    if (!lab) return null;
    if (lab.slug === "inverse-kinematics-playground") return IKPlayground;
    if (lab.slug === "pid-controller-tuning") return PIDTuningLab;
    if (lab.slug === "trajectory-tracking") return TrajectoryTrackingLab;
    if (lab.slug === "differential-drive-robot") return DifferentialDriveLab;
    return null;
  }, [lab]);

  const fullAccess = lab ? hasFullLabAccess(lab) : false;
  const previewAvailable = lab ? canPreviewLab(lab) : false;

  const startLab = useCallback(() => {
    if (!lab) return;
    setRunState("starting");
    setRunMode(true);
    router.replace(`/labs/${lab.slug}?mode=run`, { scroll: false });
    window.setTimeout(() => setRunState(fullAccess ? "running_unlocked" : "running_preview"), 0);
  }, [fullAccess, lab, router]);

  const exitLab = useCallback(() => {
    if (!lab) return;
    setRunMode(false);
    setRunState("idle");
    openedFromQuery.current = false;
    router.replace(`/labs/${lab.slug}`, { scroll: false });
  }, [lab, router]);

  useEffect(() => {
    if (!lab || openedFromQuery.current || searchParams.get("mode") !== "run") return;
    openedFromQuery.current = true;
    startLab();
  }, [lab, searchParams, startLab]);

  async function handleSave(state: Record<string, unknown>, progressPercentage: number, completedChallengeIds: number[]) {
    if (!user || !lab) {
      toast({ title: "Login to save progress", description: "The lab preview still works, but saved progress requires an unlocked learner account." });
      return;
    }
    if (!hasFullLabAccess(lab)) {
      toast({ title: "Unlock the course to save progress", description: "Timed previews are local. Full progress saving is included with course access.", variant: "error" });
      return;
    }
    const saved = await api.saveLabProgress(lab.slug, {
      status: progressPercentage >= 100 ? "completed" : "in_progress",
      progress_percentage: progressPercentage,
      last_state_json: state,
      completed_challenge_ids: completedChallengeIds,
    });
    setProgress(saved);
    toast({ title: "Lab progress saved" });
  }

  async function handleComplete(state: Record<string, unknown>, completedChallengeIds: number[]) {
    if (!user || !lab) {
      toast({ title: "Login to complete this lab", description: "Completion and certificates need a saved learner account.", variant: "error" });
      router.push(`/login?next=/labs/${params.slug}`);
      return;
    }
    if (!hasFullLabAccess(lab)) {
      toast({ title: "Unlock the course to complete this lab", description: "Completion tracking is available after the related course is unlocked.", variant: "error" });
      return;
    }
    await api.saveLabProgress(lab.slug, {
      status: "completed",
      progress_percentage: 100,
      last_state_json: state,
      completed_challenge_ids: completedChallengeIds,
    });
    const completed = await api.completeLab(lab.slug);
    setProgress(completed);
    setRunState("completed");
    toast({ title: "Lab marked complete" });
  }

  async function handleAttempt(input: Record<string, unknown>, result: Record<string, unknown>, score?: number | null) {
    if (!user || !lab) return;
    try {
      await api.createLabAttempt(lab.slug, { input_state_json: input, result_state_json: result, score });
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) return;
      throw error;
    }
  }

  if (loading || authLoading) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Loading lab...</section>;
  if (!lab) return <section className="mx-auto max-w-7xl px-4 py-16 text-muted-foreground sm:px-6 lg:px-8">Lab not found.</section>;

  const simulatorProps: SimulatorProps = {
    lab,
    initialState: progress?.last_state_json ?? null,
    savedChallengeIds: progress?.completed_challenge_ids ?? lab.challenges.filter((challenge) => challenge.completed).map((challenge) => challenge.id),
    isAuthenticated: Boolean(user),
    isRunning: runState === "running_preview" || runState === "running_unlocked",
    isPaused: runState === "paused",
    isExpired: runState === "expired",
    onSave: handleSave,
    onComplete: handleComplete,
    onAttempt: handleAttempt,
  };

  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <LabHeader lab={lab} userLoggedIn={Boolean(user)} />
      <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
        <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{formatPreviewDuration(labPreviewDuration(lab))}</Badge>
              <Badge variant={fullAccess ? "default" : "outline"}>{fullAccess ? "Unlimited Access" : "Preview Available"}</Badge>
              {lab.linked_course_title ? <Badge variant="blue">{lab.linked_course_title}</Badge> : null}
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold">Launch the lab cockpit</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              Starting this lab opens a fixed fullscreen workspace with its own HUD, timer, simulator, controls, telemetry, and a safe Exit Lab button.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {fullAccess || previewAvailable ? (
              <Button type="button" onClick={startLab} disabled={runState === "starting"}>
                <Play className="h-4 w-4" />
                {runState === "starting" ? "Starting..." : labPrimaryCta(lab, Boolean(user))}
              </Button>
            ) : null}
            {lab.linked_course_slug ? (
              <Button asChild variant="outline">
                <Link href={`/courses/${lab.linked_course_slug}`}>
                  {fullAccess ? <Route className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  {fullAccess ? "View Course" : "Unlock Course"}
                </Link>
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link href="/courses">
                  View Courses
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </section>
      {!previewAvailable && !fullAccess ? <LabAccessLock lab={lab} isAuthenticated={Boolean(user)} /> : null}
      {runMode && Simulator ? (
        <LabFullscreenShell
          lab={lab}
          isAuthenticated={Boolean(user)}
          expired={runState === "expired"}
          onExpired={() => setRunState("expired")}
          onPausedChange={(paused) => setRunState((current) => {
            if (current === "expired" || current === "completed") return current;
            if (paused) return "paused";
            return fullAccess ? "running_unlocked" : "running_preview";
          })}
          onExit={exitLab}
        >
          <Simulator {...simulatorProps} />
        </LabFullscreenShell>
      ) : null}
    </section>
  );
}

function LabLoading() {
  return <div className="h-full min-h-0 animate-pulse rounded-lg border bg-card/50" />;
}
