"use client";

import { useEffect, useState } from "react";

/** Smooth count-up animation for numbers, disabled under prefers-reduced-motion. */
export function CountUp({
  value,
  durationMs = 360,
}: {
  value: number;
  durationMs?: number;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const step = (now: number) => {
      if (value <= 0 || reduced) {
        setDisplay(Math.max(0, value));
        return;
      }
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return <>{display}</>;
}
