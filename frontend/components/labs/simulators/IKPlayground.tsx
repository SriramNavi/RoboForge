"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LabChallengePanel } from "@/components/labs/LabChallengePanel";
import { LabControlPanel } from "@/components/labs/LabControlPanel";
import { LabResetButton } from "@/components/labs/LabResetButton";
import { LabSaveButton } from "@/components/labs/LabSaveButton";
import { LabShell } from "@/components/labs/LabShell";
import { LabSimulatorPanel } from "@/components/labs/LabSimulatorPanel";
import { LabTelemetryCard } from "@/components/labs/LabTelemetryCard";
import { LabTheoryPanel } from "@/components/labs/LabTheoryPanel";
import { SyncedSliderInput } from "@/components/labs/controls/SyncedSliderInput";
import { ToggleControl } from "@/components/labs/controls/ToggleControl";
import type { LabState, SimulatorProps } from "@/components/labs/types";

const VIEW = { width: 640, height: 420 };
const BASE = { x: 320, y: 330 };
const L1 = 132;
const L2 = 112;
const GROUND_Y = 330;

type Point = { x: number; y: number };
type Hud = {
  q1: number;
  q2: number;
  target: Point;
  end: Point;
  reachable: "reachable" | "clamped" | "outside workspace";
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function solveIk(target: Point, elbowUp: boolean): Hud & { elbow: Point; projected: Point } {
  const rawX = target.x - BASE.x;
  const rawY = BASE.y - Math.min(target.y, GROUND_Y);
  const minReach = Math.abs(L1 - L2) + 2;
  const maxReach = L1 + L2 - 2;
  const rawD = Math.hypot(rawX, rawY) || 0.0001;
  const d = clamp(rawD, minReach, maxReach);
  const scale = d / rawD;
  const x = rawX * scale;
  const y = rawY * scale;
  const cosQ2 = clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
  const q2Base = Math.acos(cosQ2);
  const q2 = elbowUp ? -q2Base : q2Base;
  const q1 = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
  const elbow = {
    x: BASE.x + L1 * Math.cos(q1),
    y: BASE.y - L1 * Math.sin(q1),
  };
  const end = {
    x: elbow.x + L2 * Math.cos(q1 + q2),
    y: elbow.y - L2 * Math.sin(q1 + q2),
  };
  const projected = { x: BASE.x + x, y: BASE.y - y };
  const reachable = target.y > GROUND_Y ? "clamped" : rawD > maxReach || rawD < minReach ? "outside workspace" : "reachable";
  return {
    q1: (q1 * 180) / Math.PI,
    q2: (q2 * 180) / Math.PI,
    target,
    end,
    elbow,
    projected,
    reachable,
  };
}

export default function IKPlayground({ lab, initialState, savedChallengeIds = [], isAuthenticated, isRunning = true, isPaused = false, isExpired = false, onSave, onComplete, onAttempt }: SimulatorProps) {
  const [target, setTarget] = useState<Point>(() => {
    const initial = initialState?.target as Point | undefined;
    return initial ?? { x: 455, y: 210 };
  });
  const [displayTarget, setDisplayTarget] = useState(target);
  const [elbowUp, setElbowUp] = useState(Boolean(initialState?.elbowUp));
  const [showWorkspace, setShowWorkspace] = useState(initialState?.showWorkspace !== false);
  const [showEquations, setShowEquations] = useState(Boolean(initialState?.showEquations));
  const [showTrail, setShowTrail] = useState(initialState?.showTrail !== false);
  const [completedIds, setCompletedIds] = useState<number[]>(savedChallengeIds);
  const [interactions, setInteractions] = useState(Number(initialState?.interactions ?? 0));
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [trailTick, setTrailTick] = useState(0);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef(false);
  const targetRef = useRef(target);
  const displayRef = useRef(displayTarget);
  const trailRef = useRef<Point[]>([]);
  const rafRef = useRef<number | null>(null);
  const reducedMotion = useRef(false);
  const simulationActive = isRunning && !isPaused && !isExpired;

  const solution = useMemo(() => solveIk(displayTarget, elbowUp), [displayTarget, elbowUp]);

  const completeByTitle = useCallback((title: string) => {
    const challenge = lab.challenges.find((item) => item.title === title);
    if (!challenge) return;
    setCompletedIds((current) => (current.includes(challenge.id) ? current : [...current, challenge.id]));
  }, [lab.challenges]);

  const recordInteraction = useCallback(() => {
    setInteractions((count) => {
      const next = count + 1;
      if (next >= 3) completeByTitle("Move three reachable targets");
      return next;
    });
  }, [completeByTitle]);

  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  useEffect(() => {
    if (!simulationActive) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = query.matches;
    const frame = () => {
      const desired = targetRef.current;
      const current = displayRef.current;
      const alpha = reducedMotion.current ? 1 : 0.18;
      const next = {
        x: current.x + (desired.x - current.x) * alpha,
        y: current.y + (desired.y - current.y) * alpha,
      };
      displayRef.current = next;
      setDisplayTarget(next);
      if (showTrail) {
        const solved = solveIk(next, elbowUp);
        const last = trailRef.current[trailRef.current.length - 1];
        if (!last || Math.hypot(last.x - solved.end.x, last.y - solved.end.y) > 4) {
          trailRef.current = [...trailRef.current.slice(-80), solved.end];
          setTrailTick((tick) => tick + 1);
        }
      }
      rafRef.current = window.requestAnimationFrame(frame);
    };
    rafRef.current = window.requestAnimationFrame(frame);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [elbowUp, showTrail, simulationActive]);

  useEffect(() => {
    if (solution.reachable !== "reachable") completeByTitle("Find the workspace boundary");
  }, [completeByTitle, solution.reachable]);

  function pointFromEvent(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: clamp(((event.clientX - rect.left) / rect.width) * VIEW.width, 0, VIEW.width),
      y: clamp(((event.clientY - rect.top) / rect.height) * VIEW.height, 40, GROUND_Y),
    };
  }

  function moveTarget(point: Point) {
    if (isExpired) return;
    const constrained = { x: point.x, y: Math.min(point.y, GROUND_Y) };
    setTarget(constrained);
    recordInteraction();
  }

  function state(): LabState {
    return { target, elbowUp, showWorkspace, showEquations, showTrail, interactions };
  }

  async function save() {
    setSaving(true);
    try {
      await onSave(state(), Math.max(10, Math.round((completedIds.length / Math.max(1, lab.challenges.length)) * 100)), completedIds);
    } finally {
      setSaving(false);
    }
  }

  async function complete() {
    setCompleting(true);
    try {
      await onAttempt({ interactions }, { q1: solution.q1, q2: solution.q2, reachable: solution.reachable }, completedIds.length === lab.challenges.length ? 100 : 70);
      await onComplete(state(), completedIds);
    } finally {
      setCompleting(false);
    }
  }

  useEffect(() => {
    const handler = () => {
      if (!isExpired) void save();
    };
    window.addEventListener("roboforge:save-lab-progress", handler);
    return () => window.removeEventListener("roboforge:save-lab-progress", handler);
  });

  const trail = trailTick >= 0 ? trailRef.current : [];
  const metrics = [
    { label: "q1", value: `${solution.q1.toFixed(1)} deg` },
    { label: "q2", value: `${solution.q2.toFixed(1)} deg` },
    { label: "target x", value: `${Math.round(solution.projected.x - BASE.x)} px`, tone: "blue" as const },
    { label: "target y", value: `${Math.round(BASE.y - solution.projected.y)} px`, tone: "blue" as const },
    { label: "reachability", value: solution.reachable, tone: solution.reachable === "reachable" ? "good" as const : "warn" as const },
    { label: "interactions", value: String(interactions) },
  ];

  return (
    <LabShell
      simulator={
        <LabSimulatorPanel>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
            className="block h-full min-h-0 w-full touch-none"
            role="img"
            aria-label="2-DOF robot arm inverse kinematics playground"
            onPointerDown={(event) => {
              if (isExpired) return;
              dragging.current = true;
              event.currentTarget.setPointerCapture(event.pointerId);
              moveTarget(pointFromEvent(event));
            }}
            onPointerMove={(event) => {
              if (isExpired) return;
              if (!dragging.current) return;
              moveTarget(pointFromEvent(event));
            }}
            onPointerUp={() => {
              dragging.current = false;
            }}
          >
            <defs>
              <filter id="ikGlow"><feGaussianBlur stdDeviation="3" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            </defs>
            <rect width={VIEW.width} height={VIEW.height} fill="rgba(3,7,18,0.72)" />
            {showWorkspace ? (
              <>
                <circle cx={BASE.x} cy={BASE.y} r={L1 + L2} fill="rgba(245,158,11,0.04)" stroke="rgba(245,158,11,0.35)" strokeDasharray="8 7" />
                <circle cx={BASE.x} cy={BASE.y} r={Math.abs(L1 - L2)} fill="none" stroke="rgba(56,189,248,0.25)" strokeDasharray="5 6" />
              </>
            ) : null}
            <line x1="35" x2="605" y1={GROUND_Y} y2={GROUND_Y} stroke="rgba(245,158,11,0.45)" strokeWidth="2" />
            <text x="44" y={GROUND_Y - 10} fill="rgba(255,255,255,0.56)" fontSize="12">platform constraint</text>
            {showTrail && trail.length > 1 ? (
              <polyline points={trail.map((point) => `${point.x},${point.y}`).join(" ")} fill="none" stroke="rgba(56,189,248,0.65)" strokeWidth="2" opacity="0.8" />
            ) : null}
            <line x1={BASE.x} y1={BASE.y} x2={solution.elbow.x} y2={solution.elbow.y} stroke="rgba(245,158,11,0.95)" strokeWidth="18" strokeLinecap="round" />
            <line x1={solution.elbow.x} y1={solution.elbow.y} x2={solution.end.x} y2={solution.end.y} stroke="rgba(251,191,36,0.92)" strokeWidth="14" strokeLinecap="round" />
            <line x1={solution.end.x} y1={solution.end.y} x2={solution.projected.x} y2={solution.projected.y} stroke="rgba(248,113,113,0.78)" strokeDasharray="5 5" />
            {[BASE, solution.elbow, solution.end].map((point, index) => (
              <circle key={index} cx={point.x} cy={point.y} r={index === 0 ? 14 : 10} fill={index === 2 ? "#38bdf8" : "#0f172a"} stroke="#38bdf8" strokeWidth="3" filter="url(#ikGlow)" />
            ))}
            <circle cx={solution.projected.x} cy={solution.projected.y} r="9" fill="#f97316" stroke="#fed7aa" strokeWidth="3" filter="url(#ikGlow)" />
            <text x={solution.projected.x + 14} y={solution.projected.y - 12} fill="#fed7aa" fontSize="13">target</text>
            {showEquations ? (
              <g>
                <rect x="26" y="24" width="278" height="98" rx="8" fill="rgba(0,0,0,0.55)" stroke="rgba(255,255,255,0.12)" />
                <text x="42" y="50" fill="#f59e0b" fontSize="13">cos(q2) = (d^2 - l1^2 - l2^2) / (2 l1 l2)</text>
                <text x="42" y="76" fill="#e5e7eb" fontSize="13">q1 = atan2(y,x) - atan2(l2 sin(q2), l1 + l2 cos(q2))</text>
                <text x="42" y="102" fill="#bae6fd" fontSize="13">elbow mode changes the sign of q2</text>
              </g>
            ) : null}
          </svg>
        </LabSimulatorPanel>
      }
      controls={
        <LabControlPanel>
          <SyncedSliderInput label="Target X" value={Math.round(target.x)} min={20} max={620} step={1} unit="px" disabled={isExpired} onChange={(value) => moveTarget({ ...target, x: value })} />
          <SyncedSliderInput label="Target Y" value={Math.round(target.y)} min={50} max={GROUND_Y} step={1} unit="px" disabled={isExpired} onChange={(value) => moveTarget({ ...target, y: value })} />
          <ToggleControl label="Elbow up" checked={elbowUp} disabled={isExpired} onChange={(checked) => { setElbowUp(checked); completeByTitle("Switch elbow mode"); }} />
          <ToggleControl label="Show workspace" checked={showWorkspace} disabled={isExpired} onChange={setShowWorkspace} />
          <ToggleControl label="Show equations" checked={showEquations} disabled={isExpired} onChange={(checked) => { setShowEquations(checked); if (checked) completeByTitle("Explain q1 and q2"); }} />
          <ToggleControl label="Show trail" checked={showTrail} disabled={isExpired} onChange={setShowTrail} />
          <div className="col-span-full flex flex-wrap gap-2 pt-1">
            <LabResetButton disabled={isExpired} onClick={() => { trailRef.current = []; setTarget({ x: 455, y: 210 }); setInteractions(0); }} />
            <LabSaveButton authenticated={isAuthenticated} saving={saving} disabled={isExpired} onClick={save} />
            <Button size="sm" onClick={complete} disabled={isExpired || !interactions || completing}>
              <CheckCircle2 className="h-4 w-4" />
              {completing ? "Completing..." : "Mark complete"}
            </Button>
          </div>
          {!isAuthenticated ? <p className="col-span-full text-xs text-muted-foreground">Timed previews work without login. Unlock the course to remove the timer and save progress.</p> : null}
        </LabControlPanel>
      }
      telemetry={<LabTelemetryCard metrics={metrics} />}
      theory={
        <LabTheoryPanel title="What this lab teaches">
          <p>Move the target and watch the joint angles update. Forward kinematics predicts the end-effector from q1 and q2; inverse kinematics computes q1 and q2 from a desired x/y target.</p>
          <p className="mt-2">Targets outside the reachable workspace are projected back to the feasible region, just like a real controller must handle impossible commands.</p>
        </LabTheoryPanel>
      }
      challenges={<LabChallengePanel challenges={lab.challenges} completedIds={completedIds} onToggle={(id) => setCompletedIds((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])} />}
    />
  );
}
