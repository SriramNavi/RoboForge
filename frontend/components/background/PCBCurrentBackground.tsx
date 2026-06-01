"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type Intensity = "low" | "medium" | "high";
type Variant = "default" | "dashboard" | "lab" | "admin";
type ScreenSize = "mobile" | "tablet" | "desktop";

type Point = { x: number; y: number };

type TracePath = {
  path: Point[];
  length: number;
  tone: "gold" | "blue";
  opacity: number;
};

type CurrentPulse = {
  path: Point[];
  length: number;
  distance: number;
  speed: number;
  trailLength: number;
  opacity: number;
  delay: number;
  active: boolean;
  seed: number;
  tone: "gold" | "orange";
};

type JunctionNode = Point & {
  key: string;
  tone: "gold" | "blue";
  opacity: number;
};

type SceneConfig = {
  pulseCount: number;
  traceCount: number;
  nodeCount: number;
  traceOpacity: number;
  pulseOpacity: number;
};

type Scene = {
  width: number;
  height: number;
  gridSize: number;
  traces: TracePath[];
  pulses: CurrentPulse[];
  nodes: JunctionNode[];
  config: SceneConfig;
};

type PCBCurrentBackgroundProps = {
  intensity?: Intensity;
  variant?: Variant;
  disabled?: boolean;
};

const DIRECTIONS: Point[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

const INTENSITY_CONFIG: Record<
  Intensity,
  {
    pulses: Record<ScreenSize, number>;
    traces: Record<ScreenSize, number>;
    nodes: Record<ScreenSize, number>;
    traceOpacity: number;
    pulseOpacity: number;
    layerOpacity: number;
  }
> = {
  low: {
    pulses: { desktop: 7, tablet: 5, mobile: 3 },
    traces: { desktop: 22, tablet: 16, mobile: 10 },
    nodes: { desktop: 34, tablet: 24, mobile: 16 },
    traceOpacity: 0.038,
    pulseOpacity: 0.32,
    layerOpacity: 0.44,
  },
  medium: {
    pulses: { desktop: 11, tablet: 7, mobile: 4 },
    traces: { desktop: 32, tablet: 22, mobile: 14 },
    nodes: { desktop: 48, tablet: 32, mobile: 20 },
    traceOpacity: 0.052,
    pulseOpacity: 0.42,
    layerOpacity: 0.54,
  },
  high: {
    pulses: { desktop: 16, tablet: 10, mobile: 6 },
    traces: { desktop: 42, tablet: 30, mobile: 18 },
    nodes: { desktop: 60, tablet: 42, mobile: 26 },
    traceOpacity: 0.066,
    pulseOpacity: 0.52,
    layerOpacity: 0.62,
  },
};

const VARIANT_SCALE: Record<Variant, number> = {
  default: 0.88,
  dashboard: 0.68,
  lab: 0.62,
  admin: 0.58,
};

export function PCBCurrentBackground({
  intensity = "medium",
  variant,
  disabled = false,
}: PCBCurrentBackgroundProps) {
  const pathname = usePathname();
  const resolvedVariant = variant ?? getVariantFromPath(pathname);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const sceneRef = useRef<Scene | null>(null);
  const reducedMotionRef = useRef(false);
  const lastFrameTimeRef = useRef<number | null>(null);
  const profile = INTENSITY_CONFIG[intensity];
  const layerOpacity = profile.layerOpacity * VARIANT_SCALE[resolvedVariant];

  useEffect(() => {
    if (disabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = motionQuery.matches;

    const resizeCanvas = () => {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      sceneRef.current = createScene(width, height, intensity, resolvedVariant);
      drawScene(ctx, sceneRef.current, performance.now(), reducedMotionRef.current);
    };

    const stopLoop = () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      lastFrameTimeRef.current = null;
    };

    const animate = (timestamp: number) => {
      const scene = sceneRef.current;
      if (!scene || reducedMotionRef.current || document.hidden || document.fullscreenElement) {
        stopLoop();
        return;
      }

      const previous = lastFrameTimeRef.current ?? timestamp;
      const deltaSeconds = Math.min(0.05, Math.max(0, (timestamp - previous) / 1000));
      lastFrameTimeRef.current = timestamp;

      updatePulses(scene, deltaSeconds);
      drawScene(ctx, scene, timestamp, false);
      frameRef.current = window.requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (frameRef.current !== null || reducedMotionRef.current || document.hidden || document.fullscreenElement) {
        return;
      }
      lastFrameTimeRef.current = null;
      frameRef.current = window.requestAnimationFrame(animate);
    };

    const handleVisibilityOrFullscreenChange = () => {
      if (document.hidden || document.fullscreenElement) {
        stopLoop();
        return;
      }
      drawScene(ctx, sceneRef.current, performance.now(), reducedMotionRef.current);
      startLoop();
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      stopLoop();
      drawScene(ctx, sceneRef.current, performance.now(), reducedMotionRef.current);
      startLoop();
    };

    resizeCanvas();
    startLoop();

    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("orientationchange", resizeCanvas);
    document.addEventListener("visibilitychange", handleVisibilityOrFullscreenChange);
    document.addEventListener("fullscreenchange", handleVisibilityOrFullscreenChange);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      stopLoop();
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("orientationchange", resizeCanvas);
      document.removeEventListener("visibilitychange", handleVisibilityOrFullscreenChange);
      document.removeEventListener("fullscreenchange", handleVisibilityOrFullscreenChange);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, [disabled, intensity, resolvedVariant]);

  if (disabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-screen w-screen mix-blend-screen"
      data-roboforge-pcb-current="true"
      style={{ opacity: layerOpacity }}
    />
  );
}

function getVariantFromPath(pathname: string): Variant {
  if (pathname.startsWith("/admin")) return "admin";
  if (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/payment") ||
    pathname.includes("/lessons/")
  ) {
    return "dashboard";
  }
  if (pathname.startsWith("/labs")) return "lab";
  return "default";
}

function createScene(width: number, height: number, intensity: Intensity, variant: Variant): Scene {
  const screen = getScreenSize(width);
  const base = INTENSITY_CONFIG[intensity];
  const scale = VARIANT_SCALE[variant];
  const gridSize = width < 640 ? 52 : 44;
  const config: SceneConfig = {
    pulseCount: Math.max(2, Math.round(base.pulses[screen] * scale)),
    traceCount: Math.max(8, Math.round(base.traces[screen] * scale)),
    nodeCount: Math.max(10, Math.round(base.nodes[screen] * scale)),
    traceOpacity: base.traceOpacity * scale,
    pulseOpacity: base.pulseOpacity * scale,
  };

  const traces = Array.from({ length: config.traceCount }, (_, index) => {
    const path = generateOrthogonalPath(width, height, gridSize);
    return {
      path,
      length: getPathLength(path),
      tone: index % 8 === 0 ? "blue" : "gold",
      opacity: config.traceOpacity * randomBetween(0.55, 1.1),
    } satisfies TracePath;
  });

  const pulses = Array.from({ length: config.pulseCount }, (_, index) => createPulse(traces, gridSize, config, index));
  const nodes = collectJunctionNodes(traces, config.nodeCount);

  return { width, height, gridSize, traces, pulses, nodes, config };
}

function getScreenSize(width: number): ScreenSize {
  if (width < 768) return "mobile";
  if (width < 1100) return "tablet";
  return "desktop";
}

function generateOrthogonalPath(width: number, height: number, gridSize: number): Point[] {
  const start = createStartPoint(width, height, gridSize);
  const path: Point[] = [start];
  let previousDirection: Point | null = null;
  const segmentCount = randomInt(3, 6);

  for (let index = 0; index < segmentCount; index += 1) {
    const current = path[path.length - 1];
    const candidates = DIRECTIONS.filter((direction) => {
      if (!previousDirection) return true;
      return isPerpendicular(direction, previousDirection);
    }).filter((direction) => maxCellsInDirection(current, direction, width, height, gridSize) >= 2);

    if (candidates.length === 0) break;

    const direction = pick(candidates);
    const maxCells = Math.min(6, maxCellsInDirection(current, direction, width, height, gridSize));
    const cells = randomInt(2, Math.max(2, maxCells));
    const next = {
      x: current.x + direction.x * cells * gridSize,
      y: current.y + direction.y * cells * gridSize,
    };

    path.push(next);
    previousDirection = direction;
  }

  if (path.length < 3) {
    return [
      start,
      { x: clamp(start.x + gridSize * 4, gridSize, width - gridSize), y: start.y },
      {
        x: clamp(start.x + gridSize * 4, gridSize, width - gridSize),
        y: clamp(start.y + gridSize * 3, gridSize, height - gridSize),
      },
    ];
  }

  return path;
}

function createStartPoint(width: number, height: number, gridSize: number): Point {
  const maxColumn = Math.max(2, Math.floor((width - gridSize) / gridSize));
  const maxRow = Math.max(2, Math.floor((height - gridSize) / gridSize));

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const point = {
      x: randomInt(1, maxColumn) * gridSize,
      y: randomInt(1, maxRow) * gridSize,
    };

    if (!isInQuietHeroZone(point, width, height) || attempt > 6) {
      return point;
    }
  }

  return { x: gridSize, y: gridSize };
}

function isInQuietHeroZone(point: Point, width: number, height: number) {
  if (width < 900) return false;
  return point.x > width * 0.24 && point.x < width * 0.76 && point.y > height * 0.16 && point.y < height * 0.54;
}

function maxCellsInDirection(point: Point, direction: Point, width: number, height: number, gridSize: number) {
  if (direction.x > 0) return Math.floor((width - gridSize - point.x) / gridSize);
  if (direction.x < 0) return Math.floor((point.x - gridSize) / gridSize);
  if (direction.y > 0) return Math.floor((height - gridSize - point.y) / gridSize);
  return Math.floor((point.y - gridSize) / gridSize);
}

function isPerpendicular(a: Point, b: Point) {
  return (a.x !== 0 && b.y !== 0) || (a.y !== 0 && b.x !== 0);
}

function createPulse(traces: TracePath[], gridSize: number, config: SceneConfig, index: number): CurrentPulse {
  const trace = pick(traces);
  const initiallyActive = index % 3 !== 0;

  return {
    path: trace.path,
    length: trace.length,
    distance: initiallyActive ? randomBetween(0, Math.max(gridSize * 2, trace.length * 0.65)) : 0,
    speed: randomBetween(34, 74),
    trailLength: randomInt(5, 8),
    opacity: config.pulseOpacity * randomBetween(0.78, 1.12),
    delay: initiallyActive ? 0 : randomBetween(0.7, 4.8),
    active: initiallyActive,
    seed: Math.random() * Math.PI * 2,
    tone: index % 4 === 0 ? "orange" : "gold",
  };
}

function resetPulse(pulse: CurrentPulse, scene: Scene) {
  const trace = pick(scene.traces);
  pulse.path = trace.path;
  pulse.length = trace.length;
  pulse.distance = 0;
  pulse.speed = randomBetween(34, 78);
  pulse.trailLength = randomInt(5, 8);
  pulse.opacity = scene.config.pulseOpacity * randomBetween(0.78, 1.12);
  pulse.delay = randomBetween(0.9, 5.4);
  pulse.active = false;
  pulse.seed = Math.random() * Math.PI * 2;
  pulse.tone = Math.random() > 0.72 ? "orange" : "gold";
}

function updatePulses(scene: Scene, deltaSeconds: number) {
  for (const pulse of scene.pulses) {
    if (!pulse.active) {
      pulse.delay -= deltaSeconds;
      if (pulse.delay <= 0) {
        pulse.active = true;
        pulse.distance = 0;
      }
      continue;
    }

    pulse.distance += pulse.speed * deltaSeconds;

    if (pulse.distance > pulse.length + scene.gridSize * 0.26 * pulse.trailLength) {
      resetPulse(pulse, scene);
    }
  }
}

function drawScene(ctx: CanvasRenderingContext2D, scene: Scene | null, timestamp: number, reducedMotion: boolean) {
  if (!scene) return;

  ctx.clearRect(0, 0, scene.width, scene.height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const trace of scene.traces) {
    drawTrace(ctx, trace);
  }

  const nodeGlows = reducedMotion ? new Map<string, number>() : getNodeGlows(scene);
  for (const node of scene.nodes) {
    drawJunctionNode(ctx, node, nodeGlows.get(node.key) ?? 0);
  }

  if (reducedMotion) return;

  ctx.globalCompositeOperation = "lighter";
  for (const pulse of scene.pulses) {
    drawPulse(ctx, pulse, scene.gridSize, timestamp);
  }
  ctx.globalCompositeOperation = "source-over";
}

function drawTrace(ctx: CanvasRenderingContext2D, trace: TracePath) {
  if (trace.path.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(trace.path[0].x, trace.path[0].y);
  for (const point of trace.path.slice(1)) {
    ctx.lineTo(point.x, point.y);
  }

  const color = trace.tone === "blue" ? [56, 189, 248] : [245, 158, 11];
  ctx.lineWidth = trace.tone === "blue" ? 0.75 : 0.9;
  ctx.strokeStyle = rgba(color[0], color[1], color[2], trace.opacity);
  ctx.stroke();
}

function drawJunctionNode(ctx: CanvasRenderingContext2D, node: JunctionNode, glow: number) {
  const color = node.tone === "blue" ? [56, 189, 248] : [245, 158, 11];
  const baseRadius = node.tone === "blue" ? 1.15 : 1.3;

  if (glow > 0.01) {
    const gradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 10 + glow * 7);
    gradient.addColorStop(0, rgba(color[0], color[1], color[2], 0.22 * glow));
    gradient.addColorStop(1, rgba(color[0], color[1], color[2], 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(node.x, node.y, 10 + glow * 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = rgba(color[0], color[1], color[2], node.opacity + glow * 0.14);
  ctx.beginPath();
  ctx.arc(node.x, node.y, baseRadius + glow * 0.65, 0, Math.PI * 2);
  ctx.fill();
}

function drawPulse(ctx: CanvasRenderingContext2D, pulse: CurrentPulse, gridSize: number, timestamp: number) {
  if (!pulse.active) return;

  const spacing = gridSize * 0.25;
  const fadeIn = clamp(pulse.distance / (gridSize * 0.8), 0, 1);
  const fadeOut = pulse.distance > pulse.length ? clamp(1 - (pulse.distance - pulse.length) / (spacing * pulse.trailLength), 0, 1) : 1;
  const lifeAlpha = fadeIn * fadeOut;
  const flicker = 0.88 + Math.sin(timestamp * 0.005 + pulse.seed) * 0.08;
  const color = pulse.tone === "orange" ? [249, 115, 22] : [251, 191, 36];

  for (let index = pulse.trailLength; index >= 1; index -= 1) {
    const trailDistance = pulse.distance - index * spacing;
    const trailPoint = getPointAtDistance(pulse.path, trailDistance);
    if (!trailPoint) continue;

    const trailAlpha = pulse.opacity * (1 - index / (pulse.trailLength + 1)) * lifeAlpha * flicker;
    ctx.fillStyle = rgba(color[0], color[1], color[2], trailAlpha * 0.82);
    ctx.beginPath();
    ctx.arc(trailPoint.x, trailPoint.y, 1.2 + trailAlpha * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const head = getPointAtDistance(pulse.path, pulse.distance);
  if (!head) return;

  const headPulse = 0.5 + Math.sin(timestamp * 0.006 + pulse.seed) * 0.5;
  const glowRadius = 7 + headPulse * 4;
  const headAlpha = pulse.opacity * lifeAlpha;
  const gradient = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, glowRadius);
  gradient.addColorStop(0, rgba(255, 236, 179, headAlpha * 0.55));
  gradient.addColorStop(0.38, rgba(color[0], color[1], color[2], headAlpha * 0.28));
  gradient.addColorStop(1, rgba(color[0], color[1], color[2], 0));

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(head.x, head.y, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgba(255, 237, 185, headAlpha * 0.9);
  ctx.beginPath();
  ctx.arc(head.x, head.y, 1.9 + headPulse * 0.45, 0, Math.PI * 2);
  ctx.fill();

  drawCornerSpark(ctx, pulse, head, headAlpha, gridSize, color);
}

function drawCornerSpark(
  ctx: CanvasRenderingContext2D,
  pulse: CurrentPulse,
  head: Point,
  headAlpha: number,
  gridSize: number,
  color: number[],
) {
  const threshold = gridSize * 0.16;

  for (let index = 1; index < pulse.path.length - 1; index += 1) {
    const corner = pulse.path[index];
    const distance = getDistance(head, corner);
    if (distance > threshold) continue;

    const strength = (1 - distance / threshold) * headAlpha;
    const gradient = ctx.createRadialGradient(corner.x, corner.y, 0, corner.x, corner.y, 14);
    gradient.addColorStop(0, rgba(255, 244, 214, strength * 0.3));
    gradient.addColorStop(1, rgba(color[0], color[1], color[2], 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(corner.x, corner.y, 14, 0, Math.PI * 2);
    ctx.fill();
  }
}

function collectJunctionNodes(traces: TracePath[], maxNodes: number): JunctionNode[] {
  const nodes = new Map<string, JunctionNode>();

  for (const trace of traces) {
    for (const point of trace.path) {
      if (nodes.size >= maxNodes) return Array.from(nodes.values());
      if (Math.random() > 0.64) continue;

      const key = pointKey(point);
      if (nodes.has(key)) continue;

      nodes.set(key, {
        ...point,
        key,
        tone: trace.tone,
        opacity: trace.tone === "blue" ? 0.11 : 0.16,
      });
    }
  }

  return Array.from(nodes.values());
}

function getNodeGlows(scene: Scene) {
  const glows = new Map<string, number>();
  const threshold = scene.gridSize * 0.16;

  for (const pulse of scene.pulses) {
    if (!pulse.active) continue;
    const head = getPointAtDistance(pulse.path, pulse.distance);
    if (!head) continue;

    for (const point of pulse.path) {
      const distance = getDistance(head, point);
      if (distance > threshold) continue;
      const key = pointKey(point);
      const glow = (1 - distance / threshold) * pulse.opacity;
      glows.set(key, Math.max(glows.get(key) ?? 0, glow));
    }
  }

  return glows;
}

function getPathLength(path: Point[]) {
  let length = 0;
  for (let index = 1; index < path.length; index += 1) {
    length += Math.abs(path[index].x - path[index - 1].x) + Math.abs(path[index].y - path[index - 1].y);
  }
  return length;
}

function getPointAtDistance(path: Point[], distance: number): Point | null {
  if (path.length === 0 || distance < 0) return null;
  if (distance <= 0) return path[0];

  let remaining = distance;

  for (let index = 1; index < path.length; index += 1) {
    const start = path[index - 1];
    const end = path[index];
    const segmentLength = Math.abs(end.x - start.x) + Math.abs(end.y - start.y);

    if (remaining <= segmentLength) {
      const ratio = segmentLength === 0 ? 0 : remaining / segmentLength;
      return {
        x: start.x + (end.x - start.x) * ratio,
        y: start.y + (end.y - start.y) * ratio,
      };
    }

    remaining -= segmentLength;
  }

  return path[path.length - 1];
}

function pointKey(point: Point) {
  return `${Math.round(point.x)}:${Math.round(point.y)}`;
}

function getDistance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function randomInt(min: number, max: number) {
  return Math.floor(randomBetween(min, max + 1));
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function rgba(red: number, green: number, blue: number, alpha: number) {
  return `rgba(${red}, ${green}, ${blue}, ${clamp(alpha, 0, 1)})`;
}
