"use client";

type MandalaDiscProps = {
  size?: "sm" | "md" | "lg" | "hero";
  speed?: number;
  bpm?: number;
  energy?: number;
  bass?: number;
  glow?: boolean;
  isPaused?: boolean;
  className?: string;
};

const SPOKES = Array.from({ length: 12 }, (_, i) => i * 30);

const SIZE_CLASSES = {
  sm: "h-28 w-28 sm:h-36 sm:w-36",
  md: "h-44 w-44 sm:h-60 sm:w-60",
  lg: "h-44 w-44 sm:h-72 sm:w-72",
  hero: "h-64 w-64 sm:h-96 sm:w-96",
} as const;

/** Rotating rangoli/mandala SVG disc usable across hero, unlock, player, and empty states. */
export function MandalaDisc({
  size = "lg",
  speed,
  bpm = 110,
  energy = 3,
  bass = 0,
  glow = true,
  isPaused = false,
  className = "",
}: MandalaDiscProps) {
  const safeBpm = Math.max(60, bpm || 110);
  const spinSeconds = speed ?? (60 / safeBpm) * 16;
  const intensity = 0.55 + (energy - 1) * 0.14;
  const bassScale = 1 + bass * 0.08 * intensity;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-center justify-center ${className}`}
    >
      <div
        className={`${SIZE_CLASSES[size]} transition-transform duration-100 ease-out will-change-transform`}
        style={{
          transform: `scale(calc(${bassScale.toFixed(3)} + var(--beat, 0) * 0.035))`,
          filter: glow
            ? `drop-shadow(0 0 calc(16px + var(--beat, 0) * 18px) rgba(255, 179, 0, ${(0.18 + bass * 0.28).toFixed(2)}))`
            : undefined,
        }}
      >
        <svg
          viewBox="0 0 240 240"
          className="mehfil-disc-spin h-full w-full opacity-[0.24]"
          style={{
            animationDuration: `${spinSeconds.toFixed(2)}s`,
            animationPlayState: isPaused ? "paused" : "running",
          }}
        >
          <circle
            cx="120"
            cy="120"
            r="108"
            fill="none"
            stroke="#FFB300"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <circle
            cx="120"
            cy="120"
            r="86"
            fill="none"
            stroke="#FF2E88"
            strokeWidth="1"
          />
          <circle
            cx="120"
            cy="120"
            r="46"
            fill="none"
            stroke="#FFB300"
            strokeWidth="1.2"
          />
          {SPOKES.map((angle) => (
            <g key={angle} transform={`rotate(${angle} 120 120)`}>
              <path
                d="M120 14 C131 38 131 58 120 74 C109 58 109 38 120 14 Z"
                fill="none"
                stroke="#FFB300"
                strokeWidth="1"
              />
              <circle cx="120" cy="24" r="2.3" fill="#FF2E88" />
            </g>
          ))}
          <circle
            cx="120"
            cy="120"
            r="14"
            fill="none"
            stroke="#FFF4E6"
            strokeWidth="1"
          />
        </svg>
      </div>
    </div>
  );
}
