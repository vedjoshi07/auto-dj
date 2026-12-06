"use client";

import { useEffect, useRef } from "react";

type AmbientBackgroundProps = {
  intensity?: 1 | 2 | 3 | 4 | 5;
  maxParticles?: number;
  isPaused?: boolean;
  burstKey?: number;
  accentShift?: "default" | "warm" | "pink" | "gold";
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  alpha: number;
  color: string;
  isBurst: boolean;
  life: number;
};

const COLORS = ["#FFB300", "#FFCA3A", "#FF2E88", "#FFF4E6"];

const GLOW_GRADIENTS = {
  default:
    "radial-gradient(56% 48% at 82% 12%, rgba(255, 179, 0, 0.16), transparent 68%), radial-gradient(48% 42% at 14% 86%, rgba(255, 46, 136, 0.12), transparent 72%)",
  warm:
    "radial-gradient(58% 50% at 78% 18%, rgba(255, 150, 0, 0.18), transparent 68%), radial-gradient(46% 40% at 20% 82%, rgba(255, 46, 136, 0.10), transparent 72%)",
  pink:
    "radial-gradient(54% 48% at 22% 16%, rgba(255, 46, 136, 0.18), transparent 68%), radial-gradient(50% 44% at 84% 84%, rgba(255, 179, 0, 0.13), transparent 72%)",
  gold:
    "radial-gradient(62% 52% at 50% 15%, rgba(255, 179, 0, 0.2), transparent 68%), radial-gradient(44% 40% at 16% 84%, rgba(255, 46, 136, 0.12), transparent 72%)",
};

/** Global dark maroon backdrop with jaali parallax, drifting glow, and capped marigold petal canvas. */
export function AmbientBackground({
  intensity = 2,
  maxParticles = 40,
  isPaused = false,
  burstKey = 0,
  accentShift = "default",
}: AmbientBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstRef = useRef<Particle[]>([]);

  useEffect(() => {
    if (burstKey === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.45;

    for (let i = 0; i < 32; i++) {
      const angle = (Math.PI * 2 * i) / 32 + (Math.random() - 0.5) * 0.3;
      const speed = 1.8 + Math.random() * 4.2;
      burstRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.1,
        size: 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.14,
        alpha: 0.95,
        color: COLORS[i % COLORS.length],
        isBurst: true,
        life: 1,
      });
    }
  }, [burstKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const count = Math.min(maxParticles, Math.max(8, intensity * 8));
    const speedScale = 0.35 + intensity * 0.18;

    const makeAmbient = (w: number, h: number, randomY = false): Particle => ({
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + 12 + Math.random() * 40,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(0.3 + Math.random() * 0.7) * speedScale,
      size: 2 + Math.random() * 3.6,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.035,
      alpha: 0.18 + Math.random() * 0.34,
      color: COLORS[Math.floor(Math.random() * 3)],
      isBurst: false,
      life: 1,
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const initRect = canvas.getBoundingClientRect();
    const ambient: Particle[] = Array.from({ length: count }, () =>
      makeAmbient(initRect.width, initRect.height, true)
    );

    let rafId = 0;
    let lastFrame = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (now - lastFrame < 16) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      lastFrame = now;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      if (!isPaused) {
        for (let i = 0; i < ambient.length; i++) {
          const p = ambient[i];
          p.x += p.vx + Math.sin(now * 0.001 + i) * 0.14;
          p.y += p.vy;
          p.rot += p.vRot;
          if (p.y < -16) {
            ambient[i] = makeAmbient(w, h, false);
          }
        }
      }

      for (let i = burstRef.current.length - 1; i >= 0; i--) {
        const b = burstRef.current[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.06;
        b.rot += b.vRot;
        b.life -= 0.018;
        if (b.life <= 0) burstRef.current.splice(i, 1);
      }

      const draw = (p: Particle) => {
        ctx.save();
        ctx.globalAlpha = p.isBurst ? p.alpha * p.life : p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      for (const p of ambient) draw(p);
      for (const b of burstRef.current) draw(b);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [intensity, maxParticles, isPaused]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        className="mehfil-glow absolute -inset-[12%] transition-all duration-700"
        style={{ background: GLOW_GRADIENTS[accentShift] }}
      />
      <svg
        className="mehfil-jaali-parallax -inset-8 h-[calc(100%+64px)] w-[calc(100%+64px)] opacity-[0.045] will-change-transform"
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
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
