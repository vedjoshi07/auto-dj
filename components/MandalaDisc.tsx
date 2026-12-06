"use client";

type MandalaDiscProps = {
  bpm: number;
  energy: number;
  bass: number;
  isPaused: boolean;
};

const SPOKES = Array.from({ length: 12 }, (_, i) => i * 30);

/** Rotating rangoli/mandala SVG disc driven by BPM rotation and bass scale/glow. */
export function MandalaDisc({
  bpm,
  energy,
  bass,
  isPaused,
}: MandalaDiscProps) {
  const safeBpm = Math.max(60, bpm || 120);
  // 16 beats per full rotation so faster tracks spin noticeably quicker
  const spinSeconds = ((60 / safeBpm) * 16).toFixed(2);
  const intensity = 0.55 + (energy - 1) * 0.14;
  const bassScale = 1 + bass * 0.08 * intensity;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute right-2 top-6 -z-0 flex items-center justify-center sm:right-6 sm:top-4"
    >
      <div
        className="h-44 w-44 transition-transform duration-100 ease-out will-change-transform sm:h-72 sm:w-72"
        style={{
          transform: `scale(calc(${bassScale.toFixed(3)} + var(--beat, 0) * 0.035))`,
          filter: `drop-shadow(0 0 calc(16px + var(--beat, 0) * 18px) rgba(255, 179, 0, ${(0.18 + bass * 0.28).toFixed(2)}))`,
        }}
      >
        <svg
          viewBox="0 0 240 240"
          className="mehfil-disc-spin h-full w-full opacity-[0.22]"
          style={{
            animationDuration: `${spinSeconds}s`,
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
          <circle cx="120" cy="120" r="14" fill="none" stroke="#FFF4E6" strokeWidth="1" />
        </svg>
      </div>
    </div>
  );
}
