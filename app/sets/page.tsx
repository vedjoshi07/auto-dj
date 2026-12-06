"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { MandalaDisc } from "@/components/MandalaDisc";
import { PageTransition } from "@/components/PageTransition";
import { Button } from "@/components/ui/Button";
import { Stagger } from "@/components/ui/Stagger";
import { BRAND } from "@/lib/brand";
import {
  CROWD_LABELS,
  GENRE_LABELS,
  OCCASION_LABELS,
} from "@/lib/labels";
import { useDjStore } from "@/lib/store/dj-store";
import type { CrowdMode, SavedSet } from "@/lib/types";

const CURVE_SPARKLINES: Record<CrowdMode, string> = {
  "warm-up": "M4 28 C20 28, 36 16, 56 14 C76 12, 92 20, 116 20",
  peak: "M4 20 C22 18, 36 6, 58 6 C80 6, 96 12, 116 10",
  "cool-down": "M4 10 C26 10, 44 20, 64 22 C84 24, 100 28, 116 30",
};

const CARD_GRADIENTS: Record<CrowdMode, string> = {
  "warm-up": "from-[#2D140E] via-[#1E0F14] to-[#1A0D12]",
  peak: "from-[#35131B] via-[#240F17] to-[#1E0F14]",
  "cool-down": "from-[#22101A] via-[#1B0D14] to-[#14080C]",
};

export default function SetsPage() {
  const router = useRouter();
  const savedSets = useDjStore((s) => s.savedSets);
  const hydrateSavedSets = useDjStore((s) => s.hydrateSavedSets);
  const deleteSavedSet = useDjStore((s) => s.deleteSavedSet);
  const loadSetupFromSaved = useDjStore((s) => s.loadSetupFromSaved);
  const resetSession = useDjStore((s) => s.resetSession);

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [exitingId, setExitingId] = useState<string | null>(null);

  useEffect(() => {
    hydrateSavedSets();
  }, [hydrateSavedSets]);

  const handleReplay = (id: string) => {
    const found = savedSets.find((s) => s.id === id);
    if (!found) return;
    loadSetupFromSaved(found.setup);
    resetSession();
    router.push("/player");
  };

  const handleConfirmDelete = (id: string) => {
    setExitingId(id);
    setTimeout(() => {
      deleteSavedSet(id);
      setExitingId(null);
      setConfirmId(null);
    }, 220);
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col justify-between overflow-x-clip px-5 py-6 sm:px-8 sm:py-10">
      <AmbientBackground intensity={2} maxParticles={32} />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between border-b border-border pb-4">
        <Link
          href="/"
          className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg hover:text-accent"
        >
          {BRAND.wordmark}
        </Link>
        <Button href="/setup" variant="primary" showArrow className="px-5 py-2">
          New Party
        </Button>
      </header>

      <PageTransition className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 py-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-secondary-text">
            Saved Vibes
          </p>
          <h1 className="font-display text-5xl font-extrabold tracking-tight bg-gradient-to-r from-[#FFF4E6] via-[#FFD15C] to-[#FFB300] bg-clip-text text-transparent sm:text-7xl">
            My Sets
          </h1>
          <p className="text-sm text-muted sm:text-base">
            Purani mehfilein — saved locally in your browser.
          </p>
        </div>

        {savedSets.length === 0 ? (
          <div className="relative flex flex-col items-center justify-center gap-5 overflow-hidden rounded-3xl border border-border bg-surface/85 p-10 text-center sm:p-14">
            <MandalaDisc size="md" speed={24} className="opacity-75" />
            <p className="max-w-md text-lg font-medium text-fg">
              Abhi koi set nahi. Pehla party shuru karo!
            </p>
            <Button href="/setup" variant="primary" showArrow pulse>
              Start the party
            </Button>
          </div>
        ) : (
          <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {savedSets.map((item) => (
              <SetTiltCard
                key={item.id}
                item={item}
                isConfirming={confirmId === item.id}
                isExiting={exitingId === item.id}
                onReplay={() => handleReplay(item.id)}
                onAskDelete={() => setConfirmId(item.id)}
                onCancelDelete={() => setConfirmId(null)}
                onConfirmDelete={() => handleConfirmDelete(item.id)}
              />
            ))}
          </Stagger>
        )}
      </PageTransition>

      <footer className="relative z-10 mx-auto w-full max-w-5xl border-t border-border pt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        {`${BRAND.wordmark} // Saved in localStorage`}
      </footer>
    </div>
  );
}

type SetTiltCardProps = {
  item: SavedSet;
  isConfirming: boolean;
  isExiting: boolean;
  onReplay: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
};

function SetTiltCard({
  item,
  isConfirming,
  isExiting,
  onReplay,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: SetTiltCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e: MouseEvent<HTMLLIElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 6).toFixed(2)),
      ry: Number((px * 6).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const crowdMode: CrowdMode = item.setup.crowd ?? "peak";
  const genreText =
    item.setup.genres.length > 0
      ? item.setup.genres.map((g) => GENRE_LABELS[g]).join(", ")
      : "All styles";
  const occasionText =
    item.setup.occasion !== "any"
      ? OCCASION_LABELS[item.setup.occasion]
      : "All scenes";

  return (
    <li
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      className={`flex list-none flex-col justify-between gap-4 rounded-3xl border border-border bg-gradient-to-br ${CARD_GRADIENTS[crowdMode]} p-6 transition-all duration-200 hover:border-accent-border hover:shadow-[0_12px_32px_rgba(255,179,0,0.16)] ${
        isExiting ? "scale-95 opacity-0" : "opacity-100"
      }`}
      style={{
        transform: `perspective(800px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-3xl font-bold tracking-tight text-fg">
            {item.name}
          </h2>
          <svg
            viewBox="0 0 120 34"
            className="h-8 w-24 shrink-0"
            aria-hidden="true"
          >
            <path
              d={CURVE_SPARKLINES[crowdMode]}
              fill="none"
              stroke="url(#mehfil-card-grad)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient
                id="mehfil-card-grad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#FFB300" />
                <stop offset="100%" stopColor="#FF2E88" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
          {occasionText} · {genreText} · {CROWD_LABELS[crowdMode]}
        </p>

        <p className="font-mono text-xs text-accent tabular-nums">
          {item.playedCount} played / {item.skippedCount} skipped
        </p>

        {item.trackTitles.length > 0 ? (
          <p className="truncate text-xs text-muted">
            {item.trackTitles.slice(0, 4).join(" → ")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
        <Button variant="primary" showArrow onClick={onReplay} className="flex-1">
          Run Vibe
        </Button>

        {isConfirming ? (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={onConfirmDelete}
              className="border-secondary text-secondary-text px-4"
            >
              Confirm
            </Button>
            <Button variant="ghost" onClick={onCancelDelete} className="px-3">
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            variant="secondary"
            onClick={onAskDelete}
            aria-label={`Delete saved set ${item.name}`}
            className="px-4"
          >
            Delete
          </Button>
        )}
      </div>
    </li>
  );
}
