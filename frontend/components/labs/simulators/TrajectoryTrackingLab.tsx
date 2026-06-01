"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Trash2 } from "lucide-react";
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

type TrajectoryType = "circle" | "lemniscate" | "line";
type Point = { x: number; y: number };
const VIEW = { width: 640, height: 420 };
const BASE = { x: 320, y: 330 };
const L1 = 132;
const L2 = 112;
const GROUND_Y = 330;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function trajectoryPoint(type: TrajectoryType, t: number, size: number): Point {
  const cx = 320;
  const cy = 195;
  if (type === "circle") return { x: cx + size * Math.cos(t), y: cy + size * Math.sin(t) };
  if (type === "lemniscate") return { x: cx + size * 1.15 * Math.sin(t), y: cy + size * Math.sin(t) * Math.cos(t) };
  const s = (Math.sin(t) + 1) / 2;
  return { x: cx - size * 1.35 + size * 2.7 * s, y: cy + 18 * Math.sin(t * 2) };
}

function solve(target: Point, elbowUp: boolean, constraints: boolean, jointLimits: boolean) {
  const constrainedTarget = { x: target.x, y: constraints ? Math.min(target.y, GROUND_Y) : target.y };
  const rawX = constrainedTarget.x - BASE.x;
  const rawY = BASE.y - constrainedTarget.y;
  const dRaw = Math.hypot(rawX, rawY) || 0.0001;
  const d = clamp(dRaw, Math.abs(L1 - L2) + 2, L1 + L2 - 2);
  const x = rawX * (d / dRaw);
  const y = rawY * (d / dRaw);
  let q2 = Math.acos(clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
  if (elbowUp) q2 *= -1;
  let q1 = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
  if (jointLimits) {
    q1 = clamp(q1, (-145 * Math.PI) / 180, (145 * Math.PI) / 180);
    q2 = clamp(q2, (-150 * Math.PI) / 180, (150 * Math.PI) / 180);
  }
  const elbow = { x: BASE.x + L1 * Math.cos(q1), y: BASE.y - L1 * Math.sin(q1) };
  const end = { x: elbow.x + L2 * Math.cos(q1 + q2), y: elbow.y - L2 * Math.sin(q1 + q2) };
  return { q1: (q1 * 180) / Math.PI, q2: (q2 * 180) / Math.PI, elbow, end, target: constrainedTarget };
}

export default function TrajectoryTrackingLab({ lab, initialState, savedChallengeIds = [], isAuthenticated, isRunning = true, isPaused = false, isExpired = false, onSave, onComplete, onAttempt }: SimulatorProps) {
  const [type, setType] = useState<TrajectoryType>((initialState?.type as TrajectoryType) ?? "circle");
  const [speed, setSpeed] = useState(Number(initialState?.speed ?? 0.75));
  const [size, setSize] = useState(Number(initialState?.size ?? 74));
  const [showDesired, setShowDesired] = useState(initialState?.showDesired !== false);
  const [showActual, setShowActual] = useState(initialState?.showActual !== false);
  const [showError, setShowError] = useState(initialState?.showError !== false);
  const [constraints, setConstraints] = useState(initialState?.constraints !== false);
  const [jointLimits, setJointLimits] = useState(Boolean(initialState?.jointLimits));
  const [completedIds, setCompletedIds] = useState<number[]>(savedChallengeIds);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [hud, setHud] = useState({ q1: 0, q2: 0, target: { x: 0, y: 0 }, actual: { x: 0, y: 0 }, error: 0 });
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);
  const phaseRef = useRef(0);
  const actualRef = useRef<Point>({ x: 390, y: 195 });
  const trailRef = useRef<Point[]>([]);
  const [trailTick, setTrailTick] = useState(0);
  const settingsRef = useRef({ type, speed, size, constraints, jointLimits });
  const simulationActive = isRunning && !isPaused && !isExpired;

  const completeByTitle = useCallback((title: string) => {
    const challenge = lab.challenges.find((item) => item.title === title);
    if (!challenge) return;
    setCompletedIds((current) => (current.includes(challenge.id) ? current : [...current, challenge.id]));
  }, [lab.challenges]);

  useEffect(() => {
    settingsRef.current = { type, speed, size, constraints, jointLimits };
    if (type === "circle") completeByTitle("Track a circle");
    if (type === "lemniscate") completeByTitle("Track a lemniscate");
    if (speed >= 1.2) completeByTitle("Increase tracking error");
    if (speed <= 0.8) completeByTitle("Reduce speed");
    if (constraints || jointLimits) completeByTitle("Enable constraints");
  }, [completeByTitle, constraints, jointLimits, size, speed, type]);

  useEffect(() => {
    if (!simulationActive) return;
    lastRef.current = null;
    const frame = (now: number) => {
      const last = lastRef.current ?? now;
      lastRef.current = now;
      const dt = Math.min(0.034, (now - last) / 1000);
      const settings = settingsRef.current;
      phaseRef.current += dt * settings.speed * 1.6;
      const desired = trajectoryPoint(settings.type, phaseRef.current, settings.size);
      const lag = clamp(0.19 - settings.speed * 0.045, 0.055, 0.18);
      actualRef.current = {
        x: actualRef.current.x + (desired.x - actualRef.current.x) * lag,
        y: actualRef.current.y + (desired.y - actualRef.current.y) * lag,
      };
      const solved = solve(actualRef.current, false, settings.constraints, settings.jointLimits);
      const error = Math.hypot(desired.x - solved.end.x, desired.y - solved.end.y);
      if (showActual) {
        const lastTrail = trailRef.current[trailRef.current.length - 1];
        if (!lastTrail || Math.hypot(lastTrail.x - solved.end.x, lastTrail.y - solved.end.y) > 3) {
          trailRef.current = [...trailRef.current.slice(-160), solved.end];
          setTrailTick((tick) => tick + 1);
        }
      }
      setHud({ q1: solved.q1, q2: solved.q2, target: desired, actual: solved.end, error });
      rafRef.current = window.requestAnimationFrame(frame);
    };
    rafRef.current = window.requestAnimationFrame(frame);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [showActual, simulationActive]);

  const desiredPath = useMemo(() => {
    return Array.from({ length: 140 }, (_, index) => trajectoryPoint(type, (index / 139) * Math.PI * 2, size));
  }, [size, type]);
  const solved = solve(hud.actual, false, constraints, jointLimits);
  const trail = trailTick >= 0 ? trailRef.current : [];

  function state(): LabState {
    return { type, speed, size, showDesired, showActual, showError, constraints, jointLimits };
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
      await onAttempt({ type, speed, size }, { trackingError: hud.error, q1: hud.q1, q2: hud.q2 }, Math.max(55, Math.round(100 - hud.error)));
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

  const telemetry = [
    { label: "q1", value: `${hud.q1.toFixed(1)} deg` },
    { label: "q2", value: `${hud.q2.toFixed(1)} deg` },
    { label: "target x", value: `${Math.round(hud.target.x - BASE.x)} px`, tone: "blue" as const },
    { label: "target y", value: `${Math.round(BASE.y - hud.target.y)} px`, tone: "blue" as const },
    { label: "tracking error", value: `${hud.error.toFixed(1)} px`, tone: hud.error < 18 ? "good" as const : "warn" as const },
    { label: "trajectory", value: type },
  ];

  return (
    <LabShell
      simulator={
        <LabSimulatorPanel>
          <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="block h-full min-h-0 w-full" role="img" aria-label="2-DOF arm trajectory tracking simulator">
            <rect width={VIEW.width} height={VIEW.height} fill="rgba(3,7,18,0.74)" />
            <circle cx={BASE.x} cy={BASE.y} r={L1 + L2} fill="rgba(245,158,11,0.03)" stroke="rgba(245,158,11,0.25)" strokeDasharray="8 7" />
            <line x1="35" x2="605" y1={GROUND_Y} y2={GROUND_Y} stroke="rgba(245,158,11,0.35)" strokeWidth="2" />
            {showDesired ? <polyline points={desiredPath.map((point) => `${point.x},${point.y}`).join(" ")} fill="none" stroke="rgba(56,189,248,0.45)" strokeWidth="2" strokeDasharray="7 7" /> : null}
            {showActual && trail.length > 1 ? <polyline points={trail.map((point) => `${point.x},${point.y}`).join(" ")} fill="none" stroke="rgba(245,158,11,0.82)" strokeWidth="3" /> : null}
            {showError ? <line x1={hud.target.x} y1={hud.target.y} x2={solved.end.x} y2={solved.end.y} stroke="rgba(248,113,113,0.82)" strokeDasharray="5 5" /> : null}
            <line x1={BASE.x} y1={BASE.y} x2={solved.elbow.x} y2={solved.elbow.y} stroke="rgba(245,158,11,0.95)" strokeWidth="18" strokeLinecap="round" />
            <line x1={solved.elbow.x} y1={solved.elbow.y} x2={solved.end.x} y2={solved.end.y} stroke="rgba(251,191,36,0.92)" strokeWidth="14" strokeLinecap="round" />
            {[BASE, solved.elbow, solved.end].map((point, index) => <circle key={index} cx={point.x} cy={point.y} r={index === 0 ? 14 : 10} fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />)}
            <circle cx={hud.target.x} cy={hud.target.y} r="8" fill="#38bdf8" stroke="#bae6fd" strokeWidth="3" />
            <circle cx={solved.end.x} cy={solved.end.y} r="6" fill="#f59e0b" />
          </svg>
        </LabSimulatorPanel>
      }
      controls={
        <LabControlPanel>
          <label className="grid min-w-0 gap-1.5 text-xs font-medium">
            Trajectory type
            <select className="h-8 rounded-md border border-border bg-background px-2 text-xs disabled:cursor-not-allowed disabled:opacity-50" value={type} disabled={isExpired} onChange={(event) => setType(event.target.value as TrajectoryType)}>
              <option value="circle">Circle</option>
              <option value="lemniscate">Lemniscate</option>
              <option value="line">Horizontal line</option>
            </select>
          </label>
          <SyncedSliderInput label="Speed" value={speed} min={0.2} max={2} step={0.05} precision={2} disabled={isExpired} onChange={setSpeed} />
          <SyncedSliderInput label="Size" value={size} min={36} max={108} step={2} unit="px" disabled={isExpired} onChange={setSize} />
          <ToggleControl label="Show desired path" checked={showDesired} disabled={isExpired} onChange={setShowDesired} />
          <ToggleControl label="Show actual path" checked={showActual} disabled={isExpired} onChange={setShowActual} />
          <ToggleControl label="Show tracking error" checked={showError} disabled={isExpired} onChange={setShowError} />
          <ToggleControl label="Ground constraint" checked={constraints} disabled={isExpired} onChange={setConstraints} />
          <ToggleControl label="Joint limits" checked={jointLimits} disabled={isExpired} onChange={setJointLimits} />
          <div className="col-span-full flex flex-wrap gap-2 pt-1">
            <LabResetButton disabled={isExpired} onClick={() => { phaseRef.current = 0; actualRef.current = { x: 390, y: 195 }; }} />
            <Button type="button" size="sm" variant="outline" disabled={isExpired} onClick={() => { trailRef.current = []; setTrailTick((tick) => tick + 1); }}>
              <Trash2 className="h-4 w-4" />
              Clear trail
            </Button>
            <LabSaveButton authenticated={isAuthenticated} saving={saving} disabled={isExpired} onClick={save} />
            <Button size="sm" onClick={complete} disabled={isExpired || completing}>
              <CheckCircle2 className="h-4 w-4" />
              {completing ? "Completing..." : "Mark complete"}
            </Button>
          </div>
        </LabControlPanel>
      }
      telemetry={<LabTelemetryCard metrics={telemetry} />}
      theory={
        <LabTheoryPanel title="Trajectory tracking">
          <p>A desired trajectory is a target path over time. A real robot tries to follow that path while respecting reach limits, joint limits, and smooth motion constraints.</p>
          <p className="mt-2">Increase speed to make tracking error easier to see. Reduce speed to give the arm more time to converge toward each target.</p>
        </LabTheoryPanel>
      }
      challenges={<LabChallengePanel challenges={lab.challenges} completedIds={completedIds} onToggle={(id) => setCompletedIds((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])} />}
    />
  );
}
