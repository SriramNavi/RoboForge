"use client";

import { useEffect, useMemo, useState } from "react";

type ViewportSize = {
  width: number;
  height: number;
};

function readViewport(): ViewportSize {
  if (typeof window === "undefined") return { width: 1440, height: 900 };
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

export function useCompactLabLayout() {
  const [viewport, setViewport] = useState<ViewportSize>(() => readViewport());

  useEffect(() => {
    const updateViewport = () => setViewport(readViewport());
    updateViewport();
    window.addEventListener("resize", updateViewport);
    window.addEventListener("orientationchange", updateViewport);
    return () => {
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("orientationchange", updateViewport);
    };
  }, []);

  return useMemo(() => {
    const isShort = viewport.height < 800;
    const isNarrow = viewport.width < 1400;
    const isBottomDocked = viewport.width < 1280;
    const isCompact = isShort || isNarrow;

    return {
      ...viewport,
      isBottomDocked,
      isCompact,
      isNarrow,
      isShort,
      topBarHeight: isCompact ? 56 : 64,
    };
  }, [viewport]);
}
