"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
import type { LabState, SimulatorProps } from "@/components/labs/types";

type Pose = { x: number; y: number; theta: number };
const DEFAULT_POSE = { x: 0, y: 0, theta: 0 };

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export default function DifferentialDriveLab({ lab, initialState, savedChallengeIds = [], isAuthenticated, isRunning = true, isPaused = false, isExpired = false, onSave, onComplete, onAttempt }: SimulatorProps) {
  const [leftVelocity, setLeftVelocity] = useState(Number(initialState?.leftVelocity ?? 0.6));
  const [rightVelocity, setRightVelocity] = useState(Number(initialState?.rightVelocity ?? 0.6));
  const [wheelBase, setWheelBase] = useState(Number(initialState?.wheelBase ?? 1.15));
  const [completedIds, setCompletedIds] = useState<number[]>(savedChallengeIds);
  const [metrics, setMetrics] = useState({ ...DEFAULT_POSE, v: 0, omega: 0 });
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poseRef = useRef<Pose>({ ...DEFAULT_POSE });
  const trailRef = useRef<Pose[]>([{ ...DEFAULT_POSE }]);
  const settingsRef = useRef({ leftVelocity, rightVelocity, wheelBase });
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);
  const simulationActive = isRunning && !isPaused && !isExpired;

  const completeByTitle = useCallback((title: string) => {
    const challenge = lab.challenges.find((item) => item.title === title);
    if (!challenge) return;
    setCompletedIds((current) => (current.includes(challenge.id) ? current : [...current, challenge.id]));
  }, [lab.challenges]);

  useEffect(() => {
    settingsRef.current = { leftVelocity, rightVelocity, wheelBase };
    if (Math.abs(leftVelocity - rightVelocity) < 0.04 && Math.abs(leftVelocity) > 0.1) {
      completeByTitle("Move straight");
      completeByTitle("Explain vL equals vR");
    }
    if (Math.abs(leftVelocity + rightVelocity) < 0.05 && Math.abs(leftVelocity) > 0.1) {
      completeByTitle("Rotate in place");
      completeByTitle("Explain vL equals negative vR");
    }
    if (Math.abs(leftVelocity - rightVelocity) > 0.25 && Math.abs(leftVelocity + rightVelocity) > 0.1) completeByTitle("Follow a curve");
  }, [completeByTitle, leftVelocity, rightVelocity, wheelBase]);

  const draw = useCallback((v: number, omega: number) => {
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
    const cx = w / 2;
    const cy = h / 2;
    const scale = 46;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(3,7,18,0.82)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.065)";
    for (let x = cx % scale; x < w; x += scale) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = cy % scale; y < h; y += scale) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    const toCanvas = (pose: Pose) => ({ x: cx + pose.x * scale, y: cy - pose.y * scale });
    const trail = trailRef.current;
    ctx.strokeStyle = "rgba(245,158,11,0.86)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    trail.forEach((pose, index) => {
      const point = toCanvas(pose);
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.stroke();
    const pose = poseRef.current;
    const point = toCanvas(pose);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(-pose.theta);
    ctx.fillStyle = "rgba(15,23,42,0.95)";
    ctx.strokeStyle = "rgba(56,189,248,0.95)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-34, -24, 68, 48, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(245,158,11,0.9)";
    ctx.fillRect(-38, -27, 12, 54);
    ctx.fillRect(26, -27, 12, 54);
    ctx.strokeStyle = "rgba(245,158,11,0.95)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(48, 0);
    ctx.stroke();
    ctx.fillStyle = "rgba(245,158,11,0.95)";
    ctx.beginPath();
    ctx.moveTo(54, 0);
    ctx.lineTo(42, -7);
    ctx.lineTo(42, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "12px monospace";
    ctx.fillText(`v=${v.toFixed(2)}  omega=${omega.toFixed(2)}`, 18, 24);
  }, []);

  useEffect(() => {
    if (!simulationActive) return;
    lastRef.current = null;
    const frame = (now: number) => {
      const last = lastRef.current ?? now;
      lastRef.current = now;
      const dt = Math.min(0.035, (now - last) / 1000);
      const settings = settingsRef.current;
      const v = (settings.rightVelocity + settings.leftVelocity) / 2;
      const omega = (settings.rightVelocity - settings.leftVelocity) / settings.wheelBase;
      const pose = poseRef.current;
      pose.x += v * Math.cos(pose.theta) * dt;
      pose.y += v * Math.sin(pose.theta) * dt;
      pose.theta += omega * dt;
      pose.x = clamp(pose.x, -5.2, 5.2);
      pose.y = clamp(pose.y, -3.8, 3.8);
      const lastTrail = trailRef.current[trailRef.current.length - 1];
      if (!lastTrail || Math.hypot(lastTrail.x - pose.x, lastTrail.y - pose.y) > 0.04) {
        trailRef.current = [...trailRef.current.slice(-420), { ...pose }];
      }
      draw(v, omega);
      if (Math.floor(now / 180) !== Math.floor(last / 180)) setMetrics({ ...pose, v, omega });
      rafRef.current = window.requestAnimationFrame(frame);
    };
    rafRef.current = window.requestAnimationFrame(frame);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [draw, simulationActive]);

  function applyPreset(preset: "forward" | "reverse" | "rotate left" | "rotate right" | "curve left" | "curve right") {
    if (preset === "forward") { setLeftVelocity(0.7); setRightVelocity(0.7); }
    if (preset === "reverse") { setLeftVelocity(-0.55); setRightVelocity(-0.55); }
    if (preset === "rotate left") { setLeftVelocity(-0.55); setRightVelocity(0.55); }
    if (preset === "rotate right") { setLeftVelocity(0.55); setRightVelocity(-0.55); }
    if (preset === "curve left") { setLeftVelocity(0.35); setRightVelocity(0.9); }
    if (preset === "curve right") { setLeftVelocity(0.9); setRightVelocity(0.35); }
  }

  function resetPose() {
    poseRef.current = { ...DEFAULT_POSE };
    trailRef.current = [{ ...DEFAULT_POSE }];
    setMetrics({ ...DEFAULT_POSE, v: 0, omega: 0 });
  }

  function state(): LabState {
    return { leftVelocity, rightVelocity, wheelBase, pose: metrics };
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
      await onAttempt({ leftVelocity, rightVelocity, wheelBase }, { pose: metrics }, completedIds.length === lab.challenges.length ? 100 : 75);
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
    { label: "x", value: metrics.x.toFixed(2) },
    { label: "y", value: metrics.y.toFixed(2) },
    { label: "theta", value: `${((metrics.theta * 180) / Math.PI).toFixed(1)} deg`, tone: "blue" as const },
    { label: "v", value: metrics.v.toFixed(2), tone: "good" as const },
    { label: "omega", value: metrics.omega.toFixed(2), tone: Math.abs(metrics.omega) > 0.2 ? "warn" as const : "default" as const },
    { label: "wheel base", value: wheelBase.toFixed(2) },
  ];

  return (
    <LabShell
      simulator={
        <LabSimulatorPanel>
          <canvas ref={canvasRef} className="h-full min-h-0 w-full rounded-lg border border-white/10" aria-label="Differential drive top-down robot simulator" />
        </LabSimulatorPanel>
      }
      controls={
        <LabControlPanel>
          <SyncedSliderInput label="Left wheel velocity" value={leftVelocity} min={-1.2} max={1.2} step={0.05} precision={2} disabled={isExpired} onChange={setLeftVelocity} />
          <SyncedSliderInput label="Right wheel velocity" value={rightVelocity} min={-1.2} max={1.2} step={0.05} precision={2} disabled={isExpired} onChange={setRightVelocity} />
          <SyncedSliderInput label="Wheel base" value={wheelBase} min={0.55} max={2.2} step={0.05} precision={2} disabled={isExpired} onChange={setWheelBase} />
          <div className="col-span-full grid grid-cols-2 gap-2">
            {(["forward", "reverse", "rotate left", "rotate right", "curve left", "curve right"] as const).map((preset) => (
              <Button key={preset} type="button" size="sm" variant="outline" disabled={isExpired} onClick={() => applyPreset(preset)}>{preset}</Button>
            ))}
          </div>
          <div className="col-span-full flex flex-wrap gap-2 pt-1">
            <LabResetButton disabled={isExpired} onClick={resetPose} />
            <Button type="button" size="sm" variant="outline" disabled={isExpired} onClick={() => { trailRef.current = [{ ...poseRef.current }]; }}>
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
        <LabTheoryPanel title="Differential drive kinematics">
          <p>When both wheels move at the same speed, the robot drives straight. When the wheels move in opposite directions, the robot rotates in place. Unequal speeds create curved paths.</p>
          <p className="mt-2">Odometry integrates the robot pose over time using x, y, theta, linear velocity, and angular velocity.</p>
        </LabTheoryPanel>
      }
      challenges={<LabChallengePanel challenges={lab.challenges} completedIds={completedIds} onToggle={(id) => setCompletedIds((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])} />}
    />
  );
}
