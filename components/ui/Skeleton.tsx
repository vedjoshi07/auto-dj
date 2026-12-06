export function Skeleton({ className = "h-6 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`mehfil-shimmer rounded-xl border border-border ${className}`}
    />
  );
}
