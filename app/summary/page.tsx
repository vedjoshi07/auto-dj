"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { PageTransition } from "@/components/PageTransition";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { Stagger } from "@/components/ui/Stagger";
import { Toast } from "@/components/ui/Toast";
import { formatTime } from "@/lib/audio/engine";
import { BRAND } from "@/lib/brand";
import {
  CROWD_LABELS,
  GENRE_LABELS,
  MOOD_LABELS,
  OCCASION_LABELS,
} from "@/lib/labels";
import { useDjStore } from "@/lib/store/dj-store";

export default function SummaryPage() {
  const router = useRouter();
  const setup = useDjStore((s) => s.setup);
  const history = useDjStore((s) => s.history);
  const lastSetDurationSec = useDjStore((s) => s.lastSetDurationSec);
  const hydrateSavedSets = useDjStore((s) => s.hydrateSavedSets);
  const saveCurrentSet = useDjStore((s) => s.saveCurrentSet);
  const resetSession = useDjStore((s) => s.resetSession);

  const [setName, setSetName] = useState("");
  const [saved, setSaved] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    hydrateSavedSets();
    const t = setTimeout(() => setBurstKey(1), 80);
    return () => clearTimeout(t);
  }, [hydrateSavedSets]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const played = history.filter((h) => h.status === "played");
  const skipped = history.filter((h) => h.status === "skipped");
  const totalSec =
    lastSetDurationSec > 0
      ? lastSetDurationSec
      : played.reduce((sum, h) => sum + Math.max(0, h.track.outPoint - h.track.inPoint), 0);

  const vibeSummary = [
    setup.occasion !== "any" ? OCCASION_LABELS[setup.occasion] : "All scenes",
    setup.genres.length > 0
      ? setup.genres.map((g) => GENRE_LABELS[g]).join(", ")
      : "All styles",
    setup.mood !== "any" ? MOOD_LABELS[setup.mood] : "Any mood",
    CROWD_LABELS[setup.crowd],
  ].join(" · ");

  const handleSaveYes = () => {
    saveCurrentSet(setName);
    setSaved(true);
    showToast("Set saved");
  };

  const handleDiscardNo = () => {
    resetSession();
    router.push("/");
  };

  const handleShare = async () => {
    const shareText = `${BRAND.name} — Party ka set (${played.length} played, ${formatTime(totalSec)}): ${
      played.map((p) => p.track.title).join(" -> ") || vibeSummary
    }`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${BRAND.name} — Party ka set`,
          text: shareText,
          url: window.location.origin,
        });
      } else {
        await navigator.clipboard.writeText(shareText);
      }
      showToast("Set copied to share");
    } catch {
      showToast("Ready to share");
    }
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col justify-between overflow-x-clip px-5 py-6 sm:px-8 sm:py-10">
      <AmbientBackground intensity={3} maxParticles={40} burstKey={burstKey} />
      <Toast message={toastMsg} />

      <header className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between border-b border-border pb-4">
        <Link
          href="/"
          className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg hover:text-accent"
        >
          {BRAND.wordmark}
        </Link>
        <Link
          href="/sets"
          className="font-mono text-xs uppercase tracking-[0.18em] text-muted hover:text-accent"
        >
          My Sets
        </Link>
      </header>

      <PageTransition className="relative z-10 mx-auto my-auto w-full max-w-4xl space-y-8 py-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-secondary-text">
            That was the set
          </p>
          <h1 className="mehfil-scale-in font-display text-5xl font-extrabold tracking-tight bg-gradient-to-r from-[#FFF4E6] via-[#FFD15C] to-[#FFB300] bg-clip-text text-transparent sm:text-7xl">
            Party ka set
          </h1>
          <p className="text-sm text-muted sm:text-base">{vibeSummary}</p>
        </div>

        {/* Stats Row with CountUp */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-border bg-surface/90 p-4 sm:p-5">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:text-xs">
              Played
            </span>
            <p className="mt-2 font-display text-4xl font-extrabold text-accent tabular-nums sm:text-5xl">
              <CountUp value={played.length} />
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface/90 p-4 sm:p-5">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:text-xs">
              Skipped
            </span>
            <p className="mt-2 font-display text-4xl font-extrabold text-fg tabular-nums sm:text-5xl">
              <CountUp value={skipped.length} />
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface/90 p-4 sm:p-5">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:text-xs">
              Total Time
            </span>
            <p className="mt-2 font-display text-3xl font-extrabold text-secondary-text tabular-nums sm:text-5xl">
              {formatTime(totalSec)}
            </p>
          </div>
        </div>

        {history.length > 0 ? (
          <Stagger className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface/90">
            {history.map((entry, idx) => {
              const isSkipped = entry.status === "skipped";
              return (
                <div
                  key={`${entry.track.id}-${idx}`}
                  className={`flex items-center justify-between gap-4 border-l-2 border-l-transparent px-5 py-3.5 transition-all duration-150 hover:border-l-accent hover:bg-surface-raised/65 ${
                    isSkipped ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {!isSkipped ? (
                      <span
                        aria-hidden="true"
                        className="flex h-3.5 shrink-0 items-end gap-[2px]"
                      >
                        {[0, 120, 240].map((delay, i) => (
                          <span
                            key={i}
                            className="mehfil-eq-bar w-[2.5px] rounded-full bg-accent"
                            style={{ height: "12px", animationDelay: `${delay}ms` }}
                          />
                        ))}
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full bg-muted/50"
                      />
                    )}

                    <div className="min-w-0">
                      <p className="relative inline-block truncate font-medium text-fg">
                        {entry.track.title}
                        {isSkipped ? (
                          <span
                            aria-hidden="true"
                            className="mehfil-strike-line absolute left-0 right-0 top-1/2 h-[1.5px] bg-secondary-text"
                          />
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {entry.track.artist} · {entry.track.bpm} BPM ·{" "}
                        {entry.track.license}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] ${
                      !isSkipped
                        ? "bg-accent-soft text-accent"
                        : "border border-border text-muted"
                    }`}
                  >
                    {entry.status}
                  </span>
                </div>
              );
            })}
          </Stagger>
        ) : (
          <p className="rounded-2xl border border-border bg-surface/90 p-6 text-sm text-muted">
            Abhi tak koi track log nahi hua.
          </p>
        )}

        {/* Slide-up Save Sheet */}
        <section
          aria-label="Save this set"
          className="mehfil-fade-up space-y-4 rounded-3xl border border-accent-border bg-surface/95 p-6 shadow-[0_0_32px_rgba(255,179,0,0.12)] backdrop-blur-md"
        >
          {!saved ? (
            <>
              <h2 className="font-display text-3xl font-bold tracking-tight text-fg">
                Save this set?
              </h2>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={setName}
                  onChange={(e) => setSetName(e.target.value)}
                  placeholder="Naam do (e.g. Diwali Terrace Jam)"
                  aria-label="Set name"
                  className="min-h-[44px] flex-1 rounded-full border border-border bg-[#14080C] px-4 py-2.5 text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none"
                />
                <div className="flex gap-2.5">
                  <Button variant="primary" onClick={handleSaveYes}>
                    Yes
                  </Button>
                  <Button variant="ghost" onClick={handleDiscardNo}>
                    No
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.14em] text-accent">
                <svg
                  viewBox="0 0 16 16"
                  className="h-4 w-4 fill-none stroke-current"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3.5 8.5 L6.5 11.5 L12.5 5" className="mehfil-check-path" />
                </svg>
                <span>Set saved in My Sets</span>
              </div>
              <Button href="/sets" variant="secondary" showArrow>
                Open My Sets
              </Button>
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button href="/setup" variant="primary" showArrow pulse>
            Start a new party
          </Button>
          <Button variant="secondary" onClick={() => void handleShare()}>
            Share Set
          </Button>
        </div>
      </PageTransition>

      <footer className="relative z-10 mx-auto w-full max-w-4xl border-t border-border pt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        {`${BRAND.wordmark} // Party Log`}
      </footer>
    </div>
  );
}
