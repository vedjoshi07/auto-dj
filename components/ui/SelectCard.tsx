"use client";

import { useState, type MouseEvent, type ReactNode } from "react";

type SelectCardProps = {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  badgeText?: string;
  comingSoon?: boolean;
  selected: boolean;
  role?: "checkbox" | "radio";
  disabled?: boolean;
  onClick: () => void;
  children?: ReactNode;
};

/** Interactive card for wizard options with hover lift, click ripple, checkmark draw-in, and coming-soon ribbon. */
export function SelectCard({
  title,
  subtitle,
  icon,
  badgeText,
  comingSoon = false,
  selected,
  role = "checkbox",
  disabled = false,
  onClick,
  children,
}: SelectCardProps) {
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number } | null>(
    null
  );

  const isDisabled = disabled || comingSoon;

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setRipple({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      key: Date.now(),
    });
    onClick();
  };

  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      disabled={isDisabled}
      onClick={handleClick}
      className={`group relative flex min-h-[112px] w-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 ease-out active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:p-5 ${
        selected
          ? "border-accent bg-gradient-to-br from-[#2E1611] via-[#231015] to-[#1E0F14] shadow-[0_0_26px_rgba(255,179,0,0.22)]"
          : "border-border bg-surface hover:-translate-y-1 hover:border-accent-border hover:bg-surface-raised hover:shadow-[0_8px_24px_rgba(255,179,0,0.12)]"
      }`}
    >
      {ripple ? (
        <span
          key={ripple.key}
          aria-hidden="true"
          className="mehfil-ripple pointer-events-none absolute h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/25"
          style={{ left: ripple.x, top: ripple.y }}
        />
      ) : null}

      {comingSoon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 top-4 rotate-45 bg-secondary px-9 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#FFF4E6]"
        >
          Soon
        </span>
      ) : null}

      <div className="relative z-10 flex w-full items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {icon ? <span className="text-lg leading-none">{icon}</span> : null}
            <span
              className={`font-display text-xl font-bold leading-snug tracking-tight sm:text-2xl ${
                selected ? "text-accent" : "text-fg"
              }`}
            >
              {title}
            </span>
          </div>
          {subtitle ? (
            <p className="text-xs leading-relaxed text-muted">{subtitle}</p>
          ) : null}
        </div>

        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
            selected
              ? "border-accent bg-accent text-[#14080C]"
              : "border-border bg-transparent text-transparent"
          }`}
        >
          {selected ? (
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 fill-none stroke-current"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3.5 8.5 L6.5 11.5 L12.5 5" className="mehfil-check-path" />
            </svg>
          ) : null}
        </span>
      </div>

      {children ? <div className="relative z-10 mt-3 w-full">{children}</div> : null}

      {badgeText ? (
        <span
          className={`relative z-10 pt-3 font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums ${
            comingSoon ? "text-secondary-text" : "text-muted"
          }`}
        >
          {badgeText}
        </span>
      ) : null}
    </button>
  );
}
