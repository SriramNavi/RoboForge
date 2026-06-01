"use client";

import { LabAccessExpiredModal } from "@/components/labs/LabAccessExpiredModal";
import { LabFullscreenTopBar } from "@/components/labs/LabFullscreenTopBar";
import { useCompactLabLayout } from "@/hooks/useCompactLabLayout";
import { api } from "@/lib/api";
import { hasFullLabAccess, labPreviewDuration } from "@/lib/labAccess";
import { lockLabViewport } from "@/lib/labFullscreen";
import {
  expireLabPreviewUsage,
  pauseLabPreviewUsage,
  startLabPreviewUsage,
  tickLabPreviewUsage,
} from "@/lib/labPreviewStorage";
import type { Lab } from "@/types";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export function LabFullscreenShell({
  lab,
  isAuthenticated,
  expired,
  onExpired,
  onExit,
  onPausedChange,
  children,
}: {
  lab: Lab;
  isAuthenticated: boolean;
  expired: boolean;
  onExpired: () => void;
  onExit: () => void;
  onPausedChange: (paused: boolean) => void;
  children: ReactNode;
}) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const browserFullscreenActive = useRef(false);
  const exitingRef = useRef(false);
  const lastBackendSyncRef = useRef(0);
  const durationSeconds = labPreviewDuration(lab);
  const fullAccess = hasFullLabAccess(lab);
  const layout = useCompactLabLayout();
  const [remainingSeconds, setRemainingSeconds] = useState(durationSeconds);
  const [mounted, setMounted] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const syncSession = useCallback((used: number, isExpired: boolean, endpoint: "start" | "tick" | "end") => {
    if (!isAuthenticated || fullAccess) return;
    if (endpoint === "start") {
      void api.startLabSession(lab.slug).catch(() => null);
      return;
    }
    const payload = { preview_seconds_used: used, preview_expired: isExpired };
    if (endpoint === "tick") void api.tickLabSession(lab.slug, payload).catch(() => null);
    else void api.endLabSession(lab.slug, payload).catch(() => null);
  }, [fullAccess, isAuthenticated, lab.slug]);

  const pausePreview = useCallback((endpoint: "tick" | "end" = "tick") => {
    if (fullAccess) return;
    const usage = pauseLabPreviewUsage(lab.slug, durationSeconds);
    setRemainingSeconds(Math.max(0, durationSeconds - usage.totalSecondsUsed));
    syncSession(usage.totalSecondsUsed, usage.expired, endpoint);
  }, [durationSeconds, fullAccess, lab.slug, syncSession]);

  const exitLab = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    pausePreview("end");
    onPausedChange(true);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => null);
    }
    onExit();
  }, [onExit, onPausedChange, pausePreview]);

  useEffect(() => {
    if (!mounted) return;
    const unlockViewport = lockLabViewport();
    const element = overlayRef.current;
    if (element?.requestFullscreen) {
      void element.requestFullscreen().then(() => {
        browserFullscreenActive.current = true;
      }).catch(() => null);
    }
    return () => {
      unlockViewport();
      pausePreview("end");
    };
  }, [mounted, pausePreview]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (browserFullscreenActive.current && !document.fullscreenElement && !exitingRef.current) {
        exitLab();
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [exitLab]);

  useEffect(() => {
    if (fullAccess) return;
    const usage = startLabPreviewUsage(lab.slug, durationSeconds);
    setRemainingSeconds(Math.max(0, durationSeconds - usage.totalSecondsUsed));
    syncSession(usage.totalSecondsUsed, usage.expired, "start");
    if (usage.expired) {
      onExpired();
      return;
    }
    const interval = window.setInterval(() => {
      const next = tickLabPreviewUsage(lab.slug, durationSeconds);
      setRemainingSeconds(Math.max(0, durationSeconds - next.totalSecondsUsed));
      if (Date.now() - lastBackendSyncRef.current > 10000) {
        lastBackendSyncRef.current = Date.now();
        syncSession(next.totalSecondsUsed, next.expired, "tick");
      }
      if (next.expired) {
        expireLabPreviewUsage(lab.slug, durationSeconds);
        syncSession(durationSeconds, true, "end");
        onExpired();
        window.clearInterval(interval);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [durationSeconds, fullAccess, lab.slug, onExpired, syncSession]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (fullAccess || expired) return;
      if (document.hidden) {
        setPaused(true);
        onPausedChange(true);
        pausePreview("tick");
      } else {
        setPaused(false);
        onPausedChange(false);
        const usage = startLabPreviewUsage(lab.slug, durationSeconds);
        setRemainingSeconds(Math.max(0, durationSeconds - usage.totalSecondsUsed));
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [durationSeconds, expired, fullAccess, lab.slug, onPausedChange, pausePreview]);

  const shell = (
    <div
      ref={overlayRef}
      className="pointer-events-auto fixed inset-0 z-[9999] h-[100dvh] w-screen overflow-hidden bg-[radial-gradient(circle_at_12%_0%,rgba(245,158,11,0.14),transparent_22rem),radial-gradient(circle_at_88%_0%,rgba(56,189,248,0.12),transparent_22rem),#020617] text-white"
      data-compact-lab={layout.isCompact ? "true" : "false"}
    >
      <div className="absolute inset-0 grid-surface opacity-25" />
      <div className="relative z-10 flex h-full min-h-0 flex-col">
        <LabFullscreenTopBar
          lab={lab}
          isAuthenticated={isAuthenticated}
          fullAccess={fullAccess}
          durationSeconds={durationSeconds}
          remainingSeconds={remainingSeconds}
          paused={paused}
          expired={expired}
          compact={layout.isCompact}
          onExit={exitLab}
        />
        <main
          className="relative min-h-0 overflow-hidden"
          style={{ height: `calc(100dvh - ${layout.topBarHeight}px)` }}
        >
          {children}
          {expired ? <LabAccessExpiredModal lab={lab} isAuthenticated={isAuthenticated} /> : null}
        </main>
      </div>
    </div>
  );

  if (!mounted) return null;
  return createPortal(shell, document.body);
}
