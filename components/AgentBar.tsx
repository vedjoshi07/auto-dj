"use client";

import { useEffect, useState } from "react";

type AgentBarProps = {
  message: string;
  isPaused: boolean;
};

/** Typewriter agent narration line with blinking caret, animated equalizer, and polite aria-live announcements. */
export function AgentBar({ message, isPaused }: AgentBarProps) {
  const [visibleLen, setVisibleLen] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? message.length
      : 0
  );

  useEffect(() => {
    if (visibleLen >= message.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const id = setInterval(() => {
      setVisibleLen((prev) => {
        const next = prev + 1;
        if (next >= message.length) {
          clearInterval(id);
        }
        return next;
      });
    }, 25);

    return () => clearInterval(id);
  }, [message.length, visibleLen]);

  const typed = message.slice(0, visibleLen);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-[#14080C]/85 px-4 py-3">
      <div
        aria-hidden="true"
        className="flex h-4 shrink-0 items-end gap-[3px]"
      >
        {[0, 140, 280, 90].map((delay, i) => (
          <span
            key={i}
            className="mehfil-eq-bar w-[3px] rounded-full bg-accent"
            style={{
              height: "14px",
              animationDelay: `${delay}ms`,
              animationPlayState: isPaused ? "paused" : "running",
              opacity: isPaused ? 0.35 : 1,
            }}
          />
        ))}
      </div>

      <p className="min-w-0 font-mono text-xs text-fg sm:text-sm">
        <span className="mr-2 font-semibold text-accent">MEHFIL //</span>
        <span aria-hidden="true">{typed}</span>
        <span
          aria-hidden="true"
          className="mehfil-caret ml-0.5 inline-block h-3.5 w-[2px] translate-y-[2px] bg-accent"
        />
        <span className="sr-only" aria-live="polite">
          {message}
        </span>
      </p>
    </div>
  );
}
