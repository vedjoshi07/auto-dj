"use client";

import type { ReactNode } from "react";

type PageTransitionProps = {
  children: ReactNode;
  direction?: "up" | "next" | "back";
  transitionKey?: string | number;
  className?: string;
};

/** Shared screen and step entrance transition wrapper respecting prefers-reduced-motion. */
export function PageTransition({
  children,
  direction = "up",
  transitionKey,
  className = "",
}: PageTransitionProps) {
  const animClass =
    direction === "next"
      ? "mehfil-slide-next"
      : direction === "back"
        ? "mehfil-slide-back"
        : "mehfil-fade-up";

  return (
    <div key={transitionKey} className={`${animClass} ${className}`}>
      {children}
    </div>
  );
}
