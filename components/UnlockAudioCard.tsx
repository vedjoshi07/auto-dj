"use client";

import { useState, type MouseEvent } from "react";
import { MandalaDisc } from "@/components/MandalaDisc";
import { Skeleton } from "@/components/ui/Skeleton";
import { Stagger } from "@/components/ui/Stagger";

type UnlockAudioCardProps = {
  filterChips: string[];
  countdownLabel: string | null;
  isLoading: boolean;
  onStart: () => void;
};

/** Pre-start unlock card with pulsing MandalaDisc, staggered filter chips, click ripple, and 3-2-1 countdown. */
export function UnlockAudioCard({
  filterChips,
  countdownLabel,
  isLoading,
  onStart,
}: UnlockAudioCardProps) {
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number } | null>(
    null
  );

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (isLoading || countdownLabel !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setRipple({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      key: Date.now(),
    });
    onStart();
  };

  return (
    <section className="relative z-10 my-auto flex flex-col items-center justify-center gap-6 overflow-hidden rounded-3xl border border-accent-border bg-surface/90 p-8 text-center backdrop-blur-md sm:p-14">
      <MandalaDisc
        size="lg"
        speed={20}
        bass={0.25}
        className="absolute left-1/2 top-1/2 -z-0 -translate-x-1/2 -translate-y-1/2 opacity-65"
      />

      <div className="relative z-10 flex max-w-xl flex-col items-center gap-5">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-secondary-text">
          Decks Tayyar Hain
        </p>

        <h1 className="font-display text-4xl font-extrabold tracking-tight bg-gradient-to-r from-[#FFF4E6] via-[#FFD15C] to-[#FFB300] bg-clip-text text-transparent sm:text-7xl">
          Click to unlock audio
        </h1>

        <Stagger
          stepMs={60}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {filterChips.map((chip) => (
            <span
              key={chip}
              className="rounded-full border border-accent-border bg-accent-soft px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-accent"
            >
              {chip}
            </span>
          ))}
        </Stagger>

        <p className="max-w-md text-sm text-muted sm:text-base">
          Ek tap se Web Audio unlock hoga — Deck A pe pehla track cue hoga aur
          Deck B next track ready rakhega.
        </p>

        {countdownLabel !== null ? (
          <div className="flex flex-col items-center gap-3 py-2">
            <span
              key={countdownLabel}
              aria-live="assertive"
              className="mehfil-scale-in font-display text-7xl font-extrabold text-accent drop-shadow-[0_0_28px_rgba(255,179,0,0.45)] sm:text-8xl"
            >
              {countdownLabel}
            </span>
            {isLoading ? <Skeleton className="h-2.5 w-44" /> : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={handleClick}
            disabled={isLoading}
            className="mehfil-pulse-glow group relative inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-[#FFB300] via-[#FFC233] to-[#FF7A00] px-10 py-4 text-sm font-bold uppercase tracking-[0.14em] text-[#14080C] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_0_30px_rgba(255,179,0,0.48)] active:scale-[0.97] disabled:opacity-60"
          >
            {ripple ? (
              <span
                key={ripple.key}
                aria-hidden="true"
                className="mehfil-ripple pointer-events-none absolute h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFF4E6]/45"
                style={{ left: ripple.x, top: ripple.y }}
              />
            ) : null}
            <span className="relative z-10">Start auto-mix</span>
            <span
              aria-hidden="true"
              className="relative z-10 inline-block text-base leading-none transition-transform duration-150 group-hover:translate-x-1"
            >
              →
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
