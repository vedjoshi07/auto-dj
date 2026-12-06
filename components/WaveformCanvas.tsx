"use client";

import { useEffect, useRef } from "react";
import { formatTime } from "@/lib/audio/engine";

type WaveformCanvasProps = {
  peaks: readonly number[];
  duration: number;
  position: number;
  inPoint: number;
  outPoint: number;
  ignoreOutPoint: boolean;
  frequencyBars?: readonly number[];
  dimmed?: boolean;
};

/** Dual-layer canvas: mirrored frequency bars behind the marigold-to-pink gradient waveform & glowing playhead. */
export function WaveformCanvas({
  peaks,
  duration,
  position,
  inPoint,
  outPoint,
  ignoreOutPoint,
  frequencyBars,
  dimmed = false,
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastDrawMsRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = (force = false) => {
      const now = performance.now();
      if (!force && now - lastDrawMsRef.current < 16) {
        return; // Cap redraws at ~60 fps
      }
      lastDrawMsRef.current = now;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const safeDuration = Math.max(1, duration);
      const inRatio = Math.max(0, Math.min(1, inPoint / safeDuration));
      const outRatio = Math.max(inRatio, Math.min(1, outPoint / safeDuration));
      const posRatio = Math.max(0, Math.min(1, position / safeDuration));
      const midY = height / 2;

      // 1) Live mirrored frequency-bar visualizer behind waveform
      if (!dimmed && frequencyBars && frequencyBars.length > 0) {
        const barCount = frequencyBars.length;
        const step = width / barCount;
        const barW = Math.max(3, step * 0.56);
        const vizGrad = ctx.createLinearGradient(0, 0, width, height);
        vizGrad.addColorStop(0, "rgba(255, 179, 0, 0.24)");
        vizGrad.addColorStop(1, "rgba(255, 46, 136, 0.24)");
        ctx.fillStyle = vizGrad;

        for (let i = 0; i < barCount; i++) {
          const val = Math.max(0.05, Math.min(1, frequencyBars[i]));
          const halfH = Math.max(2, val * (height * 0.44));
          const x = i * step + (step - barW) / 2;
          const r = Math.min(barW / 2, halfH);

          ctx.beginPath();
          ctx.roundRect(x, midY - halfH, barW, halfH * 2, r);
          ctx.fill();
        }
      }

      // 2) Pre-computed waveform with marigold-to-pink played gradient
      const count = peaks.length || 64;
      const step = width / count;
      const barWidth = Math.max(2, step * 0.55);

      const playedGrad = ctx.createLinearGradient(0, 0, Math.max(1, posRatio * width), 0);
      playedGrad.addColorStop(0, "#FFB300");
      playedGrad.addColorStop(1, "#FF2E88");

      for (let i = 0; i < count; i++) {
        const ratio = i / count;
        const amp = peaks[i] ?? 0.35;
        const barH = Math.max(4, amp * (height * 0.68));
        const x = i * step + (step - barWidth) / 2;
        const y = midY - barH / 2;

        const isOutOfCue = ratio < inRatio || (!ignoreOutPoint && ratio > outRatio);
        const isPlayed = ratio <= posRatio;

        if (dimmed) {
          ctx.fillStyle = "rgba(185, 162, 143, 0.28)";
        } else if (isPlayed) {
          ctx.fillStyle = playedGrad;
        } else if (isOutOfCue) {
          ctx.fillStyle = "rgba(185, 162, 143, 0.20)";
        } else {
          ctx.fillStyle = "rgba(255, 244, 230, 0.36)";
        }

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, Math.min(barWidth / 2, 2));
        ctx.fill();
      }

      // 3) IN / OUT cue markers
      const inX = Math.round(inRatio * width) + 0.5;
      ctx.strokeStyle = "#FFB300";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(inX, 0);
      ctx.lineTo(inX, height);
      ctx.stroke();

      const outX = Math.round(outRatio * width) - 0.5;
      ctx.save();
      ctx.strokeStyle = ignoreOutPoint
        ? "rgba(185, 162, 143, 0.45)"
        : "#FF2E88";
      ctx.lineWidth = 1.5;
      if (ignoreOutPoint) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(outX, 0);
      ctx.lineTo(outX, height);
      ctx.stroke();
      ctx.restore();

      // 4) Glowing playhead
      if (!dimmed) {
        const playX = Math.round(posRatio * width) + 0.5;
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#FFB300";
        ctx.strokeStyle = "#FFF4E6";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(playX, 0);
        ctx.lineTo(playX, height);
        ctx.stroke();
        ctx.restore();
      }
    };

    draw(false);

    const observer = new ResizeObserver(() => draw(true));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [
    peaks,
    duration,
    position,
    inPoint,
    outPoint,
    ignoreOutPoint,
    frequencyBars,
    dimmed,
  ]);

  return (
    <div className="space-y-2">
      <canvas
        ref={canvasRef}
        aria-label={`Waveform with IN at ${formatTime(inPoint)} and OUT at ${formatTime(outPoint)}`}
        className={`w-full rounded-xl border border-border bg-[#14080C]/85 ${
          dimmed ? "h-12 sm:h-14" : "h-28 sm:h-32"
        }`}
      />
      <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-muted tabular-nums">
        <span className="text-accent">IN {formatTime(inPoint)}</span>
        <span>
          {formatTime(position)} / {formatTime(duration)}
        </span>
        <span
          className={
            ignoreOutPoint ? "line-through opacity-50" : "text-secondary-text"
          }
        >
          OUT {formatTime(outPoint)}
        </span>
      </div>
    </div>
  );
}
