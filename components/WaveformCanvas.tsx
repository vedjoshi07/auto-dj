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
  dimmed?: boolean;
};

/** Canvas waveform displaying precomputed peaks, IN/OUT cue markers, and a live playhead. */
export function WaveformCanvas({
  peaks,
  duration,
  position,
  inPoint,
  outPoint,
  ignoreOutPoint,
  dimmed = false,
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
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

      const count = peaks.length || 64;
      const step = width / count;
      const barWidth = Math.max(2, step * 0.58);
      const midY = height / 2;

      for (let i = 0; i < count; i++) {
        const ratio = i / count;
        const amp = peaks[i] ?? 0.35;
        const barH = Math.max(4, amp * (height * 0.72));
        const x = i * step + (step - barWidth) / 2;
        const y = midY - barH / 2;

        const isOutOfCue = ratio < inRatio || (!ignoreOutPoint && ratio > outRatio);
        const isPlayed = ratio <= posRatio;

        if (dimmed) {
          ctx.fillStyle = "rgba(185, 162, 143, 0.28)";
        } else if (isPlayed) {
          ctx.fillStyle = "#FFB300";
        } else if (isOutOfCue) {
          ctx.fillStyle = "rgba(185, 162, 143, 0.20)";
        } else {
          ctx.fillStyle = "rgba(255, 244, 230, 0.36)";
        }

        ctx.fillRect(x, y, barWidth, barH);
      }

      // IN cue marker (marigold)
      const inX = Math.round(inRatio * width) + 0.5;
      ctx.strokeStyle = "#FFB300";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(inX, 0);
      ctx.lineTo(inX, height);
      ctx.stroke();

      // OUT cue marker (rani pink, dashed when Play Full ignores it)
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

      // Playhead
      if (!dimmed) {
        const playX = Math.round(posRatio * width) + 0.5;
        ctx.strokeStyle = "#FFF4E6";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(playX, 0);
        ctx.lineTo(playX, height);
        ctx.stroke();
      }
    };

    draw();

    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [peaks, duration, position, inPoint, outPoint, ignoreOutPoint, dimmed]);

  return (
    <div className="space-y-2">
      <canvas
        ref={canvasRef}
        aria-label={`Waveform with IN at ${formatTime(inPoint)} and OUT at ${formatTime(outPoint)}`}
        className={`w-full rounded-xl border border-border bg-[#14080C]/80 ${
          dimmed ? "h-14" : "h-24 sm:h-28"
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
