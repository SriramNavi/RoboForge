"use client";

export type LabPreviewUsage = {
  totalSecondsUsed: number;
  lastStartedAt: number | null;
  expired: boolean;
};

const PREFIX = "roboforge_lab_preview_";

function keyFor(labSlug: string) {
  return `${PREFIX}${labSlug}`;
}

function safeParse(value: string | null): LabPreviewUsage {
  if (!value) return { totalSecondsUsed: 0, lastStartedAt: null, expired: false };
  try {
    const parsed = JSON.parse(value) as Partial<LabPreviewUsage>;
    return {
      totalSecondsUsed: Math.max(0, Number(parsed.totalSecondsUsed ?? 0)),
      lastStartedAt: typeof parsed.lastStartedAt === "number" ? parsed.lastStartedAt : null,
      expired: Boolean(parsed.expired),
    };
  } catch {
    return { totalSecondsUsed: 0, lastStartedAt: null, expired: false };
  }
}

function normalize(usage: LabPreviewUsage, durationSeconds: number, now = Date.now()): LabPreviewUsage {
  const activeElapsed = usage.lastStartedAt ? Math.max(0, Math.floor((now - usage.lastStartedAt) / 1000)) : 0;
  const totalSecondsUsed = Math.min(durationSeconds, Math.max(0, usage.totalSecondsUsed + activeElapsed));
  return {
    totalSecondsUsed,
    lastStartedAt: null,
    expired: usage.expired || totalSecondsUsed >= durationSeconds,
  };
}

export function readLabPreviewUsage(labSlug: string, durationSeconds: number): LabPreviewUsage {
  if (typeof window === "undefined") return { totalSecondsUsed: 0, lastStartedAt: null, expired: false };
  const normalized = normalize(safeParse(window.localStorage.getItem(keyFor(labSlug))), durationSeconds);
  window.localStorage.setItem(keyFor(labSlug), JSON.stringify(normalized));
  return normalized;
}

export function startLabPreviewUsage(labSlug: string, durationSeconds: number): LabPreviewUsage {
  if (typeof window === "undefined") return { totalSecondsUsed: 0, lastStartedAt: null, expired: false };
  const usage = readLabPreviewUsage(labSlug, durationSeconds);
  if (usage.expired) return usage;
  const next = { ...usage, lastStartedAt: Date.now() };
  window.localStorage.setItem(keyFor(labSlug), JSON.stringify(next));
  return next;
}

export function pauseLabPreviewUsage(labSlug: string, durationSeconds: number): LabPreviewUsage {
  if (typeof window === "undefined") return { totalSecondsUsed: 0, lastStartedAt: null, expired: false };
  return readLabPreviewUsage(labSlug, durationSeconds);
}

export function tickLabPreviewUsage(labSlug: string, durationSeconds: number): LabPreviewUsage {
  if (typeof window === "undefined") return { totalSecondsUsed: 0, lastStartedAt: null, expired: false };
  const raw = safeParse(window.localStorage.getItem(keyFor(labSlug)));
  if (!raw.lastStartedAt || raw.expired) return normalize(raw, durationSeconds);
  const elapsed = Math.max(0, Math.floor((Date.now() - raw.lastStartedAt) / 1000));
  const totalSecondsUsed = Math.min(durationSeconds, raw.totalSecondsUsed + elapsed);
  const next = {
    totalSecondsUsed,
    lastStartedAt: totalSecondsUsed >= durationSeconds ? null : Date.now(),
    expired: raw.expired || totalSecondsUsed >= durationSeconds,
  };
  window.localStorage.setItem(keyFor(labSlug), JSON.stringify(next));
  return next;
}

export function writeLabPreviewUsage(labSlug: string, usage: LabPreviewUsage): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(keyFor(labSlug), JSON.stringify(usage));
}

export function expireLabPreviewUsage(labSlug: string, durationSeconds: number): LabPreviewUsage {
  const usage = { totalSecondsUsed: durationSeconds, lastStartedAt: null, expired: true };
  writeLabPreviewUsage(labSlug, usage);
  return usage;
}
