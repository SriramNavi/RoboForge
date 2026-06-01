"use client";

import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";

const SVG_WIDTH = 560;
const SVG_HEIGHT = 390;
const BASE_X = 132;
const BASE_Y = 272;
const GROUND_Y = 320;
const ARM_GROUND_CLEARANCE = 22;
const MAX_ARM_CENTER_Y = GROUND_Y - ARM_GROUND_CLEARANCE;
const L1 = 158;
const L2 = 132;
const TARGET_CX = 158;
const TARGET_CY = 82;
const A = 62;
const B = 46;
const SMALL_MARGIN = 6;
const INITIAL_T = 0.85;

type KinematicsFrame = {
  desiredTargetX: number;
  desiredTargetY: number;
  targetX: number;
  targetY: number;
  base: Point;
  elbow: Point;
  end: Point;
  q1: number;
  q2: number;
};

type Point = { x: number; y: number };
type Angles = { q1: number; q2: number };
type IkCandidate = KinematicsFrame & { clearance: number };

export function AnimatedRobotArmSimulator({ className }: { className?: string }) {
  const link1Ref = useRef<SVGLineElement | null>(null);
  const link2Ref = useRef<SVGLineElement | null>(null);
  const elbowRef = useRef<SVGCircleElement | null>(null);
  const endRef = useRef<SVGCircleElement | null>(null);
  const targetRef = useRef<SVGCircleElement | null>(null);
  const desiredTargetRef = useRef<SVGCircleElement | null>(null);
  const wristToolRef = useRef<SVGRectElement | null>(null);
  const trailRef = useRef<SVGPolylineElement | null>(null);
  const trailDotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const q1Ref = useRef<HTMLSpanElement | null>(null);
  const q2Ref = useRef<HTMLSpanElement | null>(null);
  const targetXRef = useRef<HTMLSpanElement | null>(null);
  const targetYRef = useRef<HTMLSpanElement | null>(null);
  const trailPointsRef = useRef<Point[]>([]);
  const previousAnglesRef = useRef<Angles | null>(null);

  const initialFrame = useMemo(() => solveConstrainedFrame(INITIAL_T, null), []);
  const desiredTrajectoryPath = useMemo(() => makeDesiredTrajectoryPath(), []);
  const feasibleTrajectoryPath = useMemo(() => makeFeasibleTrajectoryPath(), []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyFrame = (frame: KinematicsFrame) => updateDomFrame(frame, refs());
    const refs = () => ({
      link1: link1Ref.current,
      link2: link2Ref.current,
      elbow: elbowRef.current,
      end: endRef.current,
      target: targetRef.current,
      desiredTarget: desiredTargetRef.current,
      wristTool: wristToolRef.current,
      trail: trailRef.current,
      trailDots: trailDotRefs.current,
      q1: q1Ref.current,
      q2: q2Ref.current,
      targetX: targetXRef.current,
      targetY: targetYRef.current,
      trailPoints: trailPointsRef.current,
    });

    applyFrame(initialFrame);
    previousAnglesRef.current = { q1: initialFrame.q1, q2: initialFrame.q2 };
    if (mediaQuery.matches) return undefined;

    let animationFrame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const t = INITIAL_T + ((now - start) / 1000) * 0.72;
      const frame = solveConstrainedFrame(t, previousAnglesRef.current);
      previousAnglesRef.current = { q1: frame.q1, q2: frame.q2 };
      applyFrame(frame);
      animationFrame = requestAnimationFrame(tick);
    };

    animationFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrame);
  }, [initialFrame]);

  return (
    <div
      className={cn(
        "relative h-full min-h-[430px] overflow-hidden rounded-lg border border-white/10 bg-[radial-gradient(circle_at_50%_20%,rgba(245,158,11,0.24),transparent_18rem),linear-gradient(160deg,rgba(255,255,255,0.08),rgba(255,255,255,0.025))] p-4 shadow-glow sm:p-6",
        className,
      )}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_60%_45%,rgba(56,189,248,0.12),transparent_15rem)]" />
      <div className="simulator-scanline absolute inset-0 opacity-45" />
      <div className="absolute left-8 top-10 h-px w-28 bg-gradient-to-r from-primary/0 via-primary/40 to-primary/0" />
      <div className="absolute bottom-12 right-8 h-20 w-px bg-gradient-to-b from-sky-300/0 via-sky-300/25 to-sky-300/0" />

      <div className="relative flex h-full flex-col rounded-md border border-primary/25 bg-background/70 p-4 backdrop-blur md:p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">2-DOF Arm Simulator</p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.22em] text-sky-200/70">
              trajectory: <span className="text-primary">lemniscate</span>
            </p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-sky-200/60">
              constraint: <span className="text-sky-200">ground active</span>
            </p>
          </div>
          <div className="rounded-md border border-sky-300/15 bg-sky-300/10 px-3 py-1 font-mono text-xs text-sky-100">
            live IK
          </div>
        </div>

        <div className="relative mt-4 min-h-0 flex-1 rounded-md border border-white/10 bg-black/30">
          <svg
            className="h-full min-h-[285px] w-full"
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            role="img"
            aria-label="Animated 2-DOF robot arm tracking a lemniscate trajectory with inverse kinematics"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <filter id="arm-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <linearGradient id="link1-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#ffbd4a" />
              </linearGradient>
              <linearGradient id="link2-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#fef3c7" />
                <stop offset="100%" stopColor="#eab308" />
              </linearGradient>
              <pattern id="sim-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.045)" strokeWidth="1" />
              </pattern>
            </defs>

            <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill="url(#sim-grid)" opacity="0.85" />
            <circle cx={BASE_X} cy={BASE_Y} r={L1 + L2 - SMALL_MARGIN} fill="none" stroke="#38bdf8" strokeDasharray="4 10" strokeOpacity="0.08" strokeWidth="1" />
            <path d={desiredTrajectoryPath} fill="none" stroke="#f59e0b" strokeDasharray="5 7" strokeOpacity="0.24" strokeWidth="1.3" />
            <path d={feasibleTrajectoryPath} fill="none" stroke="#38bdf8" strokeDasharray="5 7" strokeOpacity="0.42" strokeWidth="1.5" />
            <line x1="56" y1={GROUND_Y} x2="506" y2={GROUND_Y} stroke="#f59e0b" strokeOpacity="0.34" strokeWidth="1.5" />
            <line x1="56" y1={GROUND_Y + 10} x2="506" y2={GROUND_Y + 10} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 8" />
            <text x="410" y={GROUND_Y - 10} fill="#94a3b8" fontSize="10" fontFamily="monospace" letterSpacing="1.4">
              workspace constrained
            </text>
            <text x="340" y="300" fill="#f59e0b" fillOpacity="0.55" fontSize="9" fontFamily="monospace">
              desired path
            </text>
            <text x="340" y="314" fill="#7dd3fc" fillOpacity="0.72" fontSize="9" fontFamily="monospace">
              feasible path
            </text>
            <polyline ref={trailRef} fill="none" stroke="#38bdf8" strokeLinecap="round" strokeOpacity="0.38" strokeWidth="3" />
            {Array.from({ length: 18 }).map((_, index) => (
              <circle
                key={index}
                ref={(element) => {
                  trailDotRefs.current[index] = element;
                }}
                r="3.5"
                cx={svgNum(initialFrame.end.x)}
                cy={svgNum(initialFrame.end.y)}
                fill="#38bdf8"
                opacity="0"
              />
            ))}

            <line
              ref={link1Ref}
              x1={svgNum(initialFrame.base.x)}
              y1={svgNum(initialFrame.base.y)}
              x2={svgNum(initialFrame.elbow.x)}
              y2={svgNum(initialFrame.elbow.y)}
              stroke="url(#link1-gradient)"
              strokeLinecap="round"
              strokeWidth="16"
              filter="url(#arm-glow)"
            />
            <line
              ref={link2Ref}
              x1={svgNum(initialFrame.elbow.x)}
              y1={svgNum(initialFrame.elbow.y)}
              x2={svgNum(initialFrame.end.x)}
              y2={svgNum(initialFrame.end.y)}
              stroke="url(#link2-gradient)"
              strokeLinecap="round"
              strokeWidth="16"
              filter="url(#arm-glow)"
            />

            <rect
              ref={wristToolRef}
              x={svgNum(initialFrame.end.x - 6)}
              y={svgNum(initialFrame.end.y - 19)}
              width="46"
              height="16"
              rx="4"
              fill="rgba(245,158,11,0.22)"
              stroke="#f59e0b"
              strokeOpacity="0.72"
            />

            <circle ref={desiredTargetRef} cx={svgNum(BASE_X + initialFrame.desiredTargetX)} cy={svgNum(BASE_Y - initialFrame.desiredTargetY)} r="7" fill="none" stroke="#f59e0b" strokeDasharray="2 3" strokeOpacity="0.55" />
            <circle cx={BASE_X} cy={BASE_Y} r="27" fill="rgba(245,158,11,0.08)" stroke="#f59e0b" strokeWidth="4" filter="url(#arm-glow)" />
            <circle cx={BASE_X} cy={BASE_Y} r="10" fill="#020617" stroke="#fed7aa" strokeWidth="2" />
            <circle ref={elbowRef} cx={svgNum(initialFrame.elbow.x)} cy={svgNum(initialFrame.elbow.y)} r="20" fill="rgba(56,189,248,0.12)" stroke="#7dd3fc" strokeWidth="5" filter="url(#arm-glow)" />
            <circle ref={endRef} cx={svgNum(initialFrame.end.x)} cy={svgNum(initialFrame.end.y)} r="10" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="3" filter="url(#arm-glow)" />
            <circle ref={targetRef} cx={svgNum(initialFrame.end.x)} cy={svgNum(initialFrame.end.y)} r="6" fill="#f59e0b" stroke="#fed7aa" strokeWidth="2" />

            <rect x="88" y="292" width="120" height="28" rx="5" fill="rgba(15,23,42,0.96)" stroke="rgba(255,255,255,0.12)" />
            <path d={`M82 ${GROUND_Y}H214`} stroke="rgba(245,158,11,0.55)" strokeLinecap="round" strokeWidth="2" />
          </svg>

          <div className="pointer-events-none absolute right-3 top-3 grid w-[min(44%,190px)] gap-1 rounded-md border border-white/10 bg-black/45 p-3 font-mono text-[10px] text-sky-100/70 backdrop-blur">
            <div className="flex justify-between gap-2">
              <span>q1</span>
              <span ref={q1Ref} className="text-primary">0.0 deg</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>q2</span>
              <span ref={q2Ref} className="text-primary">0.0 deg</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>target x</span>
              <span ref={targetXRef} className="text-primary">0 mm</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>target y</span>
              <span ref={targetYRef} className="text-primary">0 mm</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>mode</span>
              <span className="text-sky-200">constrained IK</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>ground</span>
              <span className="text-sky-200">active</span>
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 text-xs sm:gap-3">
          {["CAD", "Servo", "IK", "Ground"].map((item) => (
            <div
              key={item}
              className="status-chip rounded-md border border-white/10 bg-white/[0.035] p-3 text-center font-mono text-muted-foreground"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function solveConstrainedFrame(t: number, previousAngles: Angles | null): KinematicsFrame {
  const desiredTarget = generateDesiredLemniscateTarget(t);
  const projectedTarget = projectTargetToValidWorkspace(desiredTarget);
  const candidates = solveIKBothBranches(projectedTarget, desiredTarget).filter((candidate) =>
    isConfigurationValid(candidate),
  );
  const chosen = chooseBestValidConfiguration(candidates, previousAngles);
  if (chosen) return chosen;

  const correctedTarget = findNearestValidTarget(projectedTarget, desiredTarget, previousAngles);
  const correctedCandidates = solveIKBothBranches(correctedTarget, desiredTarget).filter((candidate) =>
    isConfigurationValid(candidate),
  );
  return (
    chooseBestValidConfiguration(correctedCandidates, previousAngles) ??
    makeCandidate({ x: 150, y: 95 }, desiredTarget, 0.62, -1.5)
  );
}

function generateDesiredLemniscateTarget(t: number): Point {
  return {
    x: TARGET_CX + A * Math.sin(t),
    y: TARGET_CY + B * Math.sin(t) * Math.cos(t),
  };
}

function projectTargetToValidWorkspace(target: Point): Point {
  const minTargetY = BASE_Y - MAX_ARM_CENTER_Y;
  return clampReach(target.x, Math.max(target.y, minTargetY));
}

function solveIKBothBranches(target: Point, desiredTarget = target): IkCandidate[] {
  const d = Math.hypot(target.x, target.y);
  const q2Base = Math.acos(clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
  return [q2Base, -q2Base].map((q2) => {
    const q1 = Math.atan2(target.y, target.x) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
    return makeCandidate(target, desiredTarget, q1, q2);
  });
}

function makeCandidate(target: Point, desiredTarget: Point, q1: number, q2: number): IkCandidate {
  const base = { x: BASE_X, y: BASE_Y };
  const elbow = {
    x: BASE_X + L1 * Math.cos(q1),
    y: BASE_Y - L1 * Math.sin(q1),
  };
  const end = {
    x: elbow.x + L2 * Math.cos(q1 + q2),
    y: elbow.y - L2 * Math.sin(q1 + q2),
  };
  const lowestArmPoint = Math.max(base.y, elbow.y, end.y);
  return {
    desiredTargetX: desiredTarget.x,
    desiredTargetY: desiredTarget.y,
    targetX: target.x,
    targetY: target.y,
    base,
    elbow,
    end,
    q1,
    q2,
    clearance: GROUND_Y - lowestArmPoint,
  };
}

function isConfigurationValid(candidate: IkCandidate): boolean {
  return (
    candidate.base.y <= MAX_ARM_CENTER_Y &&
    candidate.elbow.y <= MAX_ARM_CENTER_Y &&
    candidate.end.y <= MAX_ARM_CENTER_Y
  );
}

function chooseBestValidConfiguration(candidates: IkCandidate[], previousAngles: Angles | null): IkCandidate | null {
  if (candidates.length === 0) return null;
  if (!previousAngles) {
    return [...candidates].sort((a, b) => b.clearance - a.clearance)[0];
  }

  return [...candidates]
    .map((candidate) => ({
      ...candidate,
      q1: unwrapAngle(candidate.q1, previousAngles.q1),
      q2: unwrapAngle(candidate.q2, previousAngles.q2),
    }))
    .sort((a, b) => angleDistance(a, previousAngles) - angleDistance(b, previousAngles))[0];
}

function findNearestValidTarget(projectedTarget: Point, desiredTarget: Point, previousAngles: Angles | null): Point {
  // If a target still creates a low elbow branch, lift it smoothly until one IK branch clears the floor.
  for (let lift = 0; lift <= 190; lift += 4) {
    const candidateTarget = clampReach(projectedTarget.x, projectedTarget.y + lift);
    const valid = chooseBestValidConfiguration(
      solveIKBothBranches(candidateTarget, desiredTarget).filter((candidate) => isConfigurationValid(candidate)),
      previousAngles,
    );
    if (valid) return candidateTarget;
  }
  return clampReach(150, 95);
}

function clampReach(x: number, y: number): Point {
  const distance = Math.hypot(x, y);
  const minReach = Math.abs(L1 - L2) + SMALL_MARGIN;
  const maxReach = L1 + L2 - SMALL_MARGIN;
  const clampedDistance = Math.min(Math.max(distance, minReach), maxReach);
  if (distance === 0) return { x: clampedDistance, y: 0 };
  const scale = clampedDistance / distance;
  return { x: x * scale, y: y * scale };
}

function makeDesiredTrajectoryPath() {
  const points: string[] = [];
  for (let i = 0; i <= 160; i += 1) {
    const t = (i / 160) * Math.PI * 2;
    const target = generateDesiredLemniscateTarget(t);
    const svgX = BASE_X + target.x;
    const svgY = BASE_Y - target.y;
    points.push(`${i === 0 ? "M" : "L"} ${svgX.toFixed(2)} ${svgY.toFixed(2)}`);
  }
  return points.join(" ");
}

function makeFeasibleTrajectoryPath() {
  const points: string[] = [];
  let previousAngles: Angles | null = null;
  for (let i = 0; i <= 160; i += 1) {
    const t = (i / 160) * Math.PI * 2;
    const frame = solveConstrainedFrame(t, previousAngles);
    previousAngles = { q1: frame.q1, q2: frame.q2 };
    const svgX = frame.end.x;
    const svgY = frame.end.y;
    points.push(`${i === 0 ? "M" : "L"} ${svgX.toFixed(2)} ${svgY.toFixed(2)}`);
  }
  return points.join(" ");
}

function updateDomFrame(
  frame: KinematicsFrame,
  refs: {
    link1: SVGLineElement | null;
    link2: SVGLineElement | null;
    elbow: SVGCircleElement | null;
    end: SVGCircleElement | null;
    target: SVGCircleElement | null;
    desiredTarget: SVGCircleElement | null;
    wristTool: SVGRectElement | null;
    trail: SVGPolylineElement | null;
    trailDots: Array<SVGCircleElement | null>;
    q1: HTMLSpanElement | null;
    q2: HTMLSpanElement | null;
    targetX: HTMLSpanElement | null;
    targetY: HTMLSpanElement | null;
    trailPoints: Point[];
  },
) {
  setLine(refs.link1, frame.base, frame.elbow);
  setLine(refs.link2, frame.elbow, frame.end);
  setCircle(refs.elbow, frame.elbow);
  setCircle(refs.end, frame.end);
  setCircle(refs.target, frame.end);
  setCircle(refs.desiredTarget, { x: BASE_X + frame.desiredTargetX, y: BASE_Y - frame.desiredTargetY });

  if (refs.wristTool) {
    const angle = -(frame.q1 + frame.q2) * (180 / Math.PI);
    refs.wristTool.setAttribute("x", `${frame.end.x - 4}`);
    refs.wristTool.setAttribute("y", `${frame.end.y - 18}`);
    refs.wristTool.setAttribute("transform", `rotate(${angle} ${frame.end.x} ${frame.end.y})`);
  }

  refs.trailPoints.push(frame.end);
  if (refs.trailPoints.length > 34) refs.trailPoints.shift();
  refs.trail?.setAttribute("points", refs.trailPoints.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" "));
  refs.trailDots.forEach((dot, index) => {
    if (!dot) return;
    const trailIndex = refs.trailPoints.length - 1 - index * 2;
    const point = refs.trailPoints[trailIndex];
    if (!point) {
      dot.setAttribute("opacity", "0");
      return;
    }
    dot.setAttribute("cx", `${point.x.toFixed(1)}`);
    dot.setAttribute("cy", `${point.y.toFixed(1)}`);
    dot.setAttribute("opacity", `${Math.max(0.05, 0.42 - index * 0.022).toFixed(3)}`);
  });

  if (refs.q1) refs.q1.textContent = `${toDegrees(frame.q1).toFixed(1)} deg`;
  if (refs.q2) refs.q2.textContent = `${toDegrees(frame.q2).toFixed(1)} deg`;
  if (refs.targetX) refs.targetX.textContent = `${frame.targetX.toFixed(0)} mm`;
  if (refs.targetY) refs.targetY.textContent = `${frame.targetY.toFixed(0)} mm`;
}

function setLine(line: SVGLineElement | null, start: Point, end: Point) {
  if (!line) return;
  line.setAttribute("x1", `${start.x}`);
  line.setAttribute("y1", `${start.y}`);
  line.setAttribute("x2", `${end.x}`);
  line.setAttribute("y2", `${end.y}`);
}

function setCircle(circle: SVGCircleElement | null, point: Point) {
  if (!circle) return;
  circle.setAttribute("cx", `${point.x}`);
  circle.setAttribute("cy", `${point.y}`);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function toDegrees(value: number) {
  return value * (180 / Math.PI);
}

function svgNum(value: number) {
  return value.toFixed(2);
}

function angleDistance(candidate: Angles, previous: Angles) {
  return Math.abs(candidate.q1 - previous.q1) + Math.abs(candidate.q2 - previous.q2);
}

function unwrapAngle(angle: number, reference: number) {
  let result = angle;
  while (result - reference > Math.PI) result -= Math.PI * 2;
  while (result - reference < -Math.PI) result += Math.PI * 2;
  return result;
}
