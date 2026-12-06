"use client";

import Link from "next/link";
import { useState } from "react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { PageTransition } from "@/components/PageTransition";
import { WaveformCanvas } from "@/components/WaveformCanvas";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { clampCueRange, formatTime } from "@/lib/audio/engine";
import { trackSource } from "@/lib/audio/track-source";
import { BRAND } from "@/lib/brand";
import { GENRE_LABELS, LANGUAGE_LABELS } from "@/lib/labels";
import type { Track } from "@/lib/types";

export function CueInspector() {
  const [tracks, setTracks] = useState<Track[]>(() => trackSource.listTracks());
  const [selectedId, setSelectedId] = useState<string>(
    () => tracks[0]?.id ?? ""
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const selected = tracks.find((t) => t.id === selectedId) ?? tracks[0];

  const updateCue = (field: "inPoint" | "outPoint", rawVal: number) => {
    if (!selected) return;
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== selected.id) return t;
        const nextIn = field === "inPoint" ? rawVal : t.inPoint;
        const nextOut = field === "outPoint" ? rawVal : t.outPoint;
        const clamped = clampCueRange(nextIn, nextOut, t.duration);
        return { ...t, ...clamped };
      })
    );
  };

  const handleCopyJson = async () => {
    if (!selected) return;
    const snippet = JSON.stringify(
      {
        id: selected.id,
        inPoint: selected.inPoint,
        outPoint: selected.outPoint,
      },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(snippet);
      setToastMsg(`Copied ${selected.id} cue points`);
      setTimeout(() => setToastMsg(null), 2400);
    } catch {
      setToastMsg("Copy failed");
    }
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col px-5 py-6 sm:px-8 sm:py-10">
      <AmbientBackground intensity={1} maxParticles={20} />
      <Toast message={toastMsg} />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between border-b border-border pb-4">
        <Link
          href="/"
          className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg hover:text-accent"
        >
          {BRAND.wordmark}
        </Link>
        <span className="rounded-full border border-accent-border bg-accent-soft px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
          Dev Cue Tool
        </span>
      </header>

      <PageTransition className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 py-8 lg:grid-cols-[1fr_1.4fr]">
        <aside className="max-h-[540px] space-y-2 overflow-y-auto rounded-2xl border border-border bg-surface/85 p-3">
          {tracks.map((t) => {
            const active = selected?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? "bg-accent-soft text-accent border border-accent-border"
                    : "text-fg hover:bg-surface-raised"
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{t.title}</p>
                  <p className="truncate font-mono text-[11px] text-muted">
                    {LANGUAGE_LABELS[t.language]} · {GENRE_LABELS[t.genre]}
                  </p>
                </div>
                <span className="font-mono text-xs text-muted tabular-nums">
                  {t.bpm}
                </span>
              </button>
            );
          })}
        </aside>

        {selected ? (
          <section className="space-y-6 rounded-3xl border border-border bg-surface/90 p-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-secondary-text">
                {selected.id} · {selected.bpm} BPM
              </p>
              <h1 className="mt-1 font-display text-4xl font-extrabold text-fg">
                {selected.title}
              </h1>
              <p className="text-sm text-muted">
                {selected.artist} · {selected.license}
              </p>
            </div>

            <WaveformCanvas
              peaks={selected.peaks}
              duration={selected.duration}
              position={selected.inPoint}
              inPoint={selected.inPoint}
              outPoint={selected.outPoint}
              ignoreOutPoint={false}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-2">
                <span className="flex justify-between font-mono text-xs uppercase text-accent">
                  <span>IN Point</span>
                  <span>{formatTime(selected.inPoint)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, selected.outPoint - 1)}
                  step={1}
                  value={selected.inPoint}
                  onChange={(e) => updateCue("inPoint", Number(e.target.value))}
                  className="w-full accent-[#FFB300]"
                />
              </label>

              <label className="space-y-2">
                <span className="flex justify-between font-mono text-xs uppercase text-secondary-text">
                  <span>OUT Point</span>
                  <span>{formatTime(selected.outPoint)}</span>
                </span>
                <input
                  type="range"
                  min={selected.inPoint + 1}
                  max={selected.duration}
                  step={1}
                  value={selected.outPoint}
                  onChange={(e) => updateCue("outPoint", Number(e.target.value))}
                  className="w-full accent-[#FF2E88]"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button variant="primary" onClick={() => void handleCopyJson()}>
                Copy Cue JSON
              </Button>
              <Button href="/" variant="secondary">
                Back Home
              </Button>
            </div>
          </section>
        ) : null}
      </PageTransition>
    </div>
  );
}
