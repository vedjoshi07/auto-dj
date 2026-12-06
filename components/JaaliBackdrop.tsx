/** Tasteful architectural jaali SVG motif with slow parallax shift + warm marigold/rani-pink glow. */
export function JaaliBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        className="mehfil-glow absolute -inset-[12%]"
        style={{
          background:
            "radial-gradient(56% 48% at 82% 12%, rgba(255, 179, 0, 0.16), transparent 68%), radial-gradient(48% 42% at 14% 86%, rgba(255, 46, 136, 0.12), transparent 72%)",
        }}
      />
      <svg
        className="mehfil-jaali-parallax -inset-8 h-[calc(100%+64px)] w-[calc(100%+64px)] opacity-[0.048] will-change-transform"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="mehfil-jaali"
            width="64"
            height="64"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M32 4 L60 32 L32 60 L4 32 Z M32 14 L50 32 L32 50 L14 32 Z M0 32 Q16 16 32 0 M64 32 Q48 16 32 0 M0 32 Q16 48 32 64 M64 32 Q48 48 32 64"
              fill="none"
              stroke="#FFB300"
              strokeWidth="0.75"
            />
            <circle cx="32" cy="32" r="2.2" fill="#FF2E88" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#mehfil-jaali)" />
      </svg>
    </div>
  );
}
