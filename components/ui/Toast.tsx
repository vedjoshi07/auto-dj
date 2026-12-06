"use client";

type ToastProps = {
  message: string | null;
  accentLabel?: string;
};

/** Accessible floating toast notification pill with aria-live="polite". */
export function Toast({ message, accentLabel }: ToastProps) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="mehfil-toast pointer-events-none fixed left-1/2 top-5 z-50 -translate-x-1/2 rounded-full border border-accent-border bg-[#1E0F14]/95 px-5 py-2 font-mono text-xs uppercase tracking-[0.14em] text-accent shadow-[0_0_28px_rgba(255,179,0,0.3)] backdrop-blur-md"
    >
      {accentLabel ? (
        <>
          {accentLabel}: <span className="font-semibold text-fg">{message}</span>
        </>
      ) : (
        <span className="font-semibold text-fg">{message}</span>
      )}
    </div>
  );
}
