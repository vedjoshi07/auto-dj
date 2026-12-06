"use client";

import { useEffect, useRef } from "react";

type PetalParticlesProps = {
  energy: number;
  isPaused: boolean;
  burstKey: number;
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

/** Floating marigold petals & sparkles scaled by track energy, with celebratory crossfade burst. */
export function PetalParticles({
  energy,
  isPaused,
  burstKey,
}: PetalParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstParticlesRef = useRef<Particle[]>([]);

  // Spawn burst particles on track transition
  useEffect(() => {
    if (burstKey === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width * 0.45;
    const cy = rect.height * 0.48;

    for (let i = 0; i < 28; i++) {
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.35;
      const speed = 1.6 + Math.random() * 3.8;
      burstParticlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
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

    const targetCount = Math.min(60, 12 + energy * 9);
    const speedScale = 0.45 + energy * 0.22;

    const makeAmbient = (w: number, h: number, randomY = false): Particle => ({
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + 10 + Math.random() * 40,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.35 + Math.random() * 0.75) * speedScale,
      size: 2.2 + Math.random() * 3.8,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.04,
      alpha: 0.22 + Math.random() * 0.36,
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
    const ambient: Particle[] = Array.from({ length: targetCount }, () =>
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
          p.x += p.vx + Math.sin(now * 0.001 + i) * 0.15;
          p.y += p.vy;
          p.rot += p.vRot;
          if (p.y < -16) {
            ambient[i] = makeAmbient(w, h, false);
          }
        }
      }

      for (let i = burstParticlesRef.current.length - 1; i >= 0; i--) {
        const b = burstParticlesRef.current[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.06;
        b.rot += b.vRot;
        b.life -= 0.022;
        if (b.life <= 0) {
          burstParticlesRef.current.splice(i, 1);
        }
      }

      const drawParticle = (p: Particle) => {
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

      for (const p of ambient) drawParticle(p);
      for (const b of burstParticlesRef.current) drawParticle(b);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [energy, isPaused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-0 h-full w-full"
    />
  );
}
