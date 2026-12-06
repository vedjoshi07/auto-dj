"use client";

import { formatTime } from "@/lib/audio/engine";

type CountdownRingProps = {
  remainingSec: number;
  progress: number;
};

/** Circular progress ring showing seconds remaining until next crossfade. */
export function CountdownRing({ remainingSec, progress }: CountdownRingProps) {
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, progress));
  const offset = circumference * (1 - clamped);

  return (
    <div className="flex items-center gap-2.5">
      <div className="relative h-11 w-11 shrink-0">
        <svg viewBox="0 0 48 48" className="h-full w-full -rotate-90">
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke="rgba(255, 244, 230, 0.14)"
            strokeWidth="3"
          />
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke="url(#mehfil-ring-grad)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-150 ease-linear"
          />
          <defs>
            <linearGradient id="mehfil-ring-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFB300" />
              <stop offset="100%" stopColor="#FF2E88" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="leading-tight">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
          Next In
        </p>
        <p className="font-mono text-sm font-semibold text-accent tabular-nums">
          {formatTime(remainingSec)}
        </p>
      </div>
    </div>
  );
}
