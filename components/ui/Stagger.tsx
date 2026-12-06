import { Children, type ReactNode } from "react";

type StaggerProps = {
  children: ReactNode;
  stepMs?: number;
  baseDelayMs?: number;
  className?: string;
};

/** Wraps children with staggered fadeUp entrance delays (default 60ms per step). */
export function Stagger({
  children,
  stepMs = 60,
  baseDelayMs = 0,
  className = "",
}: StaggerProps) {
  const items = Children.toArray(children);
  return (
    <div className={className}>
      {items.map((child, idx) => (
        <div
          key={idx}
          className="mehfil-fade-up"
          style={{ animationDelay: `${baseDelayMs + idx * stepMs}ms` }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
