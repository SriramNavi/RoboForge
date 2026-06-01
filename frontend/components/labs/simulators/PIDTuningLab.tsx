"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
import type { LabState, SimulatorProps } from "@/components/labs/types";

type Metrics = {
  time: number;
  position: number;
  velocity: number;
  target: number;
  overshoot: number;
  settlingTime: number;
  steadyStateError: number;
  controlEffort: number;
  unstable: boolean;
};

const DEFAULTS = { kp: 4, ki: 0, kd: 1.2, target: 1, mass: 1, damping: 0.55, stiffness: 0.7 };

export default function PIDTuningLab({ lab, initialState, savedChallengeIds = [], isAuthenticated, isRunning = true, isPaused = false, isExpired = false, onSave, onComplete, onAttempt }: SimulatorProps) {
  const [kp, setKp] = useState(Number(initialState?.kp ?? DEFAULTS.kp));
  const [ki, setKi] = useState(Number(initialState?.ki ?? DEFAULTS.ki));
  const [kd, setKd] = useState(Number(initialState?.kd ?? DEFAULTS.kd));
  const [target, setTarget] = useState(Number(initialState?.target ?? DEFAULTS.target));
  const [mass, setMass] = useState(Number(initialState?.mass ?? DEFAULTS.mass));
  const [damping, setDamping] = useState(Number(initialState?.damping ?? DEFAULTS.damping));
  const [completedIds, setCompletedIds] = useState<number[]>(savedChallengeIds);
  const [metrics, setMetrics] = useState<Metrics>({
    time: 0,
    position: 0,
    velocity: 0,
    target,
    overshoot: 0,
    settlingTime: 0,
    steadyStateError: 1,
    controlEffort: 0,
    unstable: false,
  });
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ position: 0, velocity: 0, integral: 0, previousError: 0, time: 0, maxPosition: 0, settledAt: 0 });
  const historyRef = useRef<{ t: number; y: number; target: number }[]>([]);
  const settingsRef = useRef({ kp, ki, kd, target, mass, damping, stiffness: DEFAULTS.stiffness });
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);
  const reducedMotion = useRef(false);
  const simulationActive = isRunning && !isPaused && !isExpired;

  const completeByTitle = useCallback((title: string) => {
    const challenge = lab.challenges.find((item) => item.title === title);
    if (!challenge) return;
    setCompletedIds((current) => (current.includes(challenge.id) ? current : [...current, challenge.id]));
  }, [lab.challenges]);

  useEffect(() => {
    settingsRef.current = { kp, ki, kd, target, mass, damping, stiffness: DEFAULTS.stiffness };
    if (kp > 0 && ki === 0 && kd === 0) completeByTitle("Use proportional control");
    if (kd > 0.4) completeByTitle("Add derivative damping");
    if (ki > 0.05) completeByTitle("Remove steady-state error");
  }, [completeByTitle, damping, kd, ki, kp, mass, target]);

  const reset = useCallback(() => {
    stateRef.current = { position: 0, velocity: 0, integral: 0, previousError: 0, time: 0, maxPosition: 0, settledAt: 0 };
    historyRef.current = [];
  }, []);

  const draw = useCallback((nextMetrics: Metrics) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(3,7,18,0.82)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    const padding = 34;
    const yScale = (value: number) => h - padding - ((value + 1.2) / 3.2) * (h - padding * 2);
    const history = historyRef.current;
    ctx.strokeStyle = "rgba(56,189,248,0.85)";
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(padding, yScale(nextMetrics.target));
    ctx.lineTo(w - padding, yScale(nextMetrics.target));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = nextMetrics.unstable ? "rgba(248,113,113,0.95)" : "rgba(245,158,11,0.98)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    history.forEach((sample, index) => {
      const x = padding + (index / Math.max(1, history.length - 1)) * (w - padding * 2);
      const y = yScale(sample.y);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.fillStyle = "rgba(245,158,11,0.92)";
    ctx.beginPath();
    ctx.arc(w - padding, yScale(nextMetrics.position), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "12px monospace";
    ctx.fillText("target", padding, yScale(nextMetrics.target) - 8);
  }, []);

  useEffect(() => {
    if (!simulationActive) return;
    lastRef.current = null;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = query.matches;
    const frame = (now: number) => {
      const last = lastRef.current ?? now;
      lastRef.current = now;
      const dt = reducedMotion.current ? 0.016 : Math.min(0.032, (now - last) / 1000);
      const settings = settingsRef.current;
      const plant = stateRef.current;
      const error = settings.target - plant.position;
      plant.integral = Math.max(-6, Math.min(6, plant.integral + error * dt));
      const derivative = (error - plant.previousError) / Math.max(0.001, dt);
      const control = settings.kp * error + settings.ki * plant.integral + settings.kd * derivative;
      const acceleration = (control - settings.damping * plant.velocity - settings.stiffness * plant.position) / settings.mass;
      plant.velocity += acceleration * dt;
      plant.position += plant.velocity * dt;
      plant.time += dt;
      plant.previousError = error;
      plant.maxPosition = Math.max(plant.maxPosition, plant.position);
      const steadyStateError = Math.abs(settings.target - plant.position);
      const overshoot = settings.target ? Math.max(0, ((plant.maxPosition - settings.target) / Math.abs(settings.target)) * 100) : 0;
      if (!plant.settledAt && plant.time > 0.4 && steadyStateError < 0.04 && Math.abs(plant.velocity) < 0.08) plant.settledAt = plant.time;
      const unstable = Math.abs(plant.position) > 3 || Math.abs(plant.velocity) > 18;
      if (unstable) {
        plant.position = Math.max(-3, Math.min(3, plant.position));
        plant.velocity *= 0.35;
      }
      historyRef.current = [...historyRef.current.slice(-220), { t: plant.time, y: plant.position, target: settings.target }];
      const nextMetrics = {
        time: plant.time,
        position: plant.position,
        velocity: plant.velocity,
        target: settings.target,
        overshoot,
        settlingTime: plant.settledAt,
        steadyStateError,
        controlEffort: Math.abs(control),
        unstable,
      };
      draw(nextMetrics);
      if (Math.floor(now / 160) !== Math.floor(last / 160)) setMetrics(nextMetrics);
      if (plant.settledAt > 0 && plant.settledAt < 4.0) completeByTitle("Settle below threshold");
      if (plant.time > 1.5 && overshoot < 10) completeByTitle("Limit overshoot");
      rafRef.current = window.requestAnimationFrame(frame);
    };
    rafRef.current = window.requestAnimationFrame(frame);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [completeByTitle, draw, simulationActive]);

  function applyPreset(name: "underdamped" | "overdamped" | "unstable" | "well tuned") {
    if (name === "underdamped") { setKp(7); setKi(0); setKd(0.1); setDamping(0.35); }
    if (name === "overdamped") { setKp(2.2); setKi(0); setKd(3.8); setDamping(1.2); }
    if (name === "unstable") { setKp(14); setKi(1.2); setKd(0); setDamping(0.2); }
    if (name === "well tuned") { setKp(5.5); setKi(0.18); setKd(2.1); setDamping(0.55); }
    reset();
  }

  function state(): LabState {
    return { kp, ki, kd, target, mass, damping, metrics };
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
      const score = metrics.unstable ? 45 : Math.max(60, Math.round(100 - metrics.overshoot - metrics.steadyStateError * 20));
      await onAttempt({ kp, ki, kd, target }, { ...metrics }, score);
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
    { label: "position", value: metrics.position.toFixed(2) },
    { label: "target", value: metrics.target.toFixed(2), tone: "blue" as const },
    { label: "overshoot", value: `${metrics.overshoot.toFixed(1)}%`, tone: metrics.overshoot < 10 ? "good" as const : "warn" as const },
    { label: "settling", value: metrics.settlingTime ? `${metrics.settlingTime.toFixed(2)}s` : "not settled", tone: metrics.settlingTime && metrics.settlingTime < 4 ? "good" as const : "default" as const },
    { label: "steady error", value: metrics.steadyStateError.toFixed(3), tone: metrics.steadyStateError < 0.05 ? "good" as const : "default" as const },
    { label: "effort", value: metrics.controlEffort.toFixed(2), tone: metrics.unstable ? "warn" as const : "default" as const },
  ];

  return (
    <LabShell
      simulator={
        <LabSimulatorPanel>
          <div className="flex h-full min-h-0 flex-col overflow-hidden">
            <div className="mb-2 flex shrink-0 items-center justify-between gap-2 text-xs">
              <span className="truncate rounded-md border border-white/10 bg-black/40 px-2 py-1 text-muted-foreground">time-domain response</span>
              <span className={`shrink-0 rounded-md border px-2 py-1 ${metrics.unstable ? "border-orange-300/40 bg-orange-300/10 text-orange-200" : "border-emerald-300/30 bg-emerald-300/10 text-emerald-200"}`}>
                {metrics.unstable ? "unstable warning" : "stable simulation"}
              </span>
            </div>
            <canvas ref={canvasRef} className="min-h-0 flex-1 rounded-lg border border-white/10" aria-label="PID controller response graph" />
          </div>
        </LabSimulatorPanel>
      }
      controls={
        <LabControlPanel>
          <SyncedSliderInput label="Kp" value={kp} min={0} max={16} step={0.1} precision={1} disabled={isExpired} onChange={(value) => { setKp(value); reset(); }} />
          <SyncedSliderInput label="Ki" value={ki} min={0} max={2} step={0.01} precision={2} disabled={isExpired} onChange={(value) => { setKi(value); reset(); }} />
          <SyncedSliderInput label="Kd" value={kd} min={0} max={6} step={0.05} precision={2} disabled={isExpired} onChange={(value) => { setKd(value); reset(); }} />
          <SyncedSliderInput label="Target setpoint" value={target} min={-0.8} max={1.8} step={0.05} precision={2} disabled={isExpired} onChange={(value) => { setTarget(value); reset(); }} />
          <SyncedSliderInput label="Mass" value={mass} min={0.4} max={3} step={0.1} precision={1} disabled={isExpired} onChange={(value) => { setMass(value); reset(); }} />
          <SyncedSliderInput label="Damping" value={damping} min={0.05} max={2} step={0.05} precision={2} disabled={isExpired} onChange={(value) => { setDamping(value); reset(); }} />
          <div className="col-span-full grid grid-cols-2 gap-2">
            {(["underdamped", "overdamped", "unstable", "well tuned"] as const).map((preset) => (
              <Button key={preset} type="button" size="sm" variant="outline" disabled={isExpired} onClick={() => applyPreset(preset)}>{preset}</Button>
            ))}
          </div>
          <div className="col-span-full flex flex-wrap gap-2 pt-1">
            <LabResetButton disabled={isExpired} onClick={reset} />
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
        <LabTheoryPanel title="Control intuition">
          <p>Proportional gain pushes harder when the error is large. Integral gain removes persistent error by accumulating it. Derivative gain damps fast changes, which can reduce oscillation and overshoot.</p>
          <p className="mt-2">The graph shows target and response over time so you can tune like an engineer: adjust one behavior, observe, then compensate.</p>
        </LabTheoryPanel>
      }
      challenges={<LabChallengePanel challenges={lab.challenges} completedIds={completedIds} onToggle={(id) => setCompletedIds((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])} />}
    />
  );
}
