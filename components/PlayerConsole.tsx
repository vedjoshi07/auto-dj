"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AgentBar } from "@/components/AgentBar";
import { AmbientBackground } from "@/components/AmbientBackground";
import { CountdownRing } from "@/components/CountdownRing";
import { MandalaDisc } from "@/components/MandalaDisc";
import { PageTransition } from "@/components/PageTransition";
import { UnlockAudioCard } from "@/components/UnlockAudioCard";
import { WaveformCanvas } from "@/components/WaveformCanvas";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Toast } from "@/components/ui/Toast";
import { selectNext } from "@/lib/agent/selector";
import {
  type AudioLevels,
  computeBeatPulse,
  DEFAULT_CROSSFADE_SEC,
  DualDeckEngine,
  formatTime,
} from "@/lib/audio/engine";
import { trackSource } from "@/lib/audio/track-source";
import { BRAND } from "@/lib/brand";
import {
  CROWD_LABELS,
  GENRE_LABELS,
  LANGUAGE_LABELS,
  MOOD_LABELS,
  OCCASION_LABELS,
} from "@/lib/labels";
import { useDjStore } from "@/lib/store/dj-store";
import type { DeckId, Track } from "@/lib/types";

const ZERO_LEVELS: AudioLevels = { bass: 0, mid: 0, treble: 0, overall: 0 };

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function PlayerConsole() {
  const router = useRouter();
  const setup = useDjStore((s) => s.setup);
  const history = useDjStore((s) => s.history);
  const recordTrackOutcome = useDjStore((s) => s.recordTrackOutcome);
  const setLastSetDurationSec = useDjStore((s) => s.setLastSetDurationSec);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DualDeckEngine | null>(null);
  const excludedIdsRef = useRef<string[]>([]);

  const [audioStarted, setAudioStarted] = useState(false);
  const [countdownLabel, setCountdownLabel] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isCrossfading, setIsCrossfading] = useState(false);
  const [playFull, setPlayFull] = useState(false);

  const [activeDeck, setActiveDeck] = useState<DeckId>("A");
  const [liveTrack, setLiveTrack] = useState<Track | null>(null);
  const [cueTrack, setCueTrack] = useState<Track | null>(null);
  const [cueSlideKey, setCueSlideKey] = useState(0);
  const [agentReason, setAgentReason] = useState<string>(
    "Tap Start auto-mix — pehla track ready hai."
  );

  const [livePos, setLivePos] = useState(0);
  const [setElapsed, setSetElapsed] = useState(0);
  const setStartMsRef = useRef<number | null>(null);

  const [levels, setLevels] = useState<AudioLevels>(ZERO_LEVELS);
  const [freqBars, setFreqBars] = useState<number[]>([]);
  const [burstKey, setBurstKey] = useState(0);
  const [toastTitle, setToastTitle] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((title: string) => {
    setToastTitle(title);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastTitle(null);
    }, 2800);
  }, []);

  const loadCueCandidate = useCallback(
    async (
      engine: DualDeckEngine,
      cueDeckId: DeckId,
      currentLive: Track | null,
      extraExclude: string[] = []
    ) => {
      const excludeIds = [
        ...excludedIdsRef.current,
        ...extraExclude,
        ...(currentLive ? [currentLive.id] : []),
      ];
      const nextChoice = selectNext(setup, useDjStore.getState().history, {
        excludeIds,
      });
      const loaded = await engine.loadTrack(
        cueDeckId,
        nextChoice.track,
        trackSource.resolveAudioUrl(nextChoice.track)
      );
      setCueTrack(loaded);
      setCueSlideKey((k) => k + 1);
      setAgentReason(nextChoice.reason);
      return loaded;
    },
    [setup]
  );

  const triggerTransition = useCallback(
    (outcome: "played" | "skipped") => {
      const engine = engineRef.current;
      if (!engine || !liveTrack || !cueTrack || engine.getIsCrossfading()) {
        return;
      }

      const outgoingTrack = liveTrack;
      const incomingTrack = cueTrack;
      recordTrackOutcome(outgoingTrack, outcome);

      setIsCrossfading(true);
      setPlayFull(false);
      setBurstKey((k) => k + 1);
      showToast(incomingTrack.title);

      engine.crossfade(DEFAULT_CROSSFADE_SEC, (newActiveDeck) => {
        setActiveDeck(newActiveDeck);
        setLiveTrack(incomingTrack);
        setLivePos(incomingTrack.inPoint);
        setIsCrossfading(false);

        const nextCueDeck: DeckId = newActiveDeck === "A" ? "B" : "A";
        void loadCueCandidate(engine, nextCueDeck, incomingTrack);
      });
    },
    [cueTrack, liveTrack, loadCueCandidate, recordTrackOutcome, showToast]
  );

  const startSet = useCallback(async () => {
    if (isLoading || countdownLabel !== null) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const engine = engineRef.current ?? new DualDeckEngine();
      engineRef.current = engine;
      // Unlock AudioContext immediately inside user gesture
      await engine.resumeOnGesture();

      const firstChoice = selectNext(setup, [], {
        excludeIds: excludedIdsRef.current,
      });
      const preloadPromise = engine.loadTrack(
        "A",
        firstChoice.track,
        trackSource.resolveAudioUrl(firstChoice.track)
      );

      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (!reduced) {
        for (const num of ["3", "2", "1"]) {
          setCountdownLabel(num);
          await sleep(420);
        }
        setCountdownLabel("Go!");
        setBurstKey((k) => k + 1);
        await sleep(260);
      }

      const loadedLive = await preloadPromise;
      setCountdownLabel(null);

      engine.startAt("A", loadedLive.inPoint, 1);
      setActiveDeck("A");
      setLiveTrack(loadedLive);
      setLivePos(loadedLive.inPoint);
      setAudioStarted(true);
      setIsPaused(false);
      setStartMsRef.current = Date.now();
      showToast(loadedLive.title);

      await loadCueCandidate(engine, "B", loadedLive);
      setAgentReason(firstChoice.reason);
    } catch (err) {
      setCountdownLabel(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not start Web Audio playback."
      );
    } finally {
      setIsLoading(false);
    }
  }, [countdownLabel, isLoading, loadCueCandidate, setup, showToast]);

  const handleTogglePause = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || !audioStarted) return;
    const paused = await engine.togglePause();
    setIsPaused(paused);
  }, [audioStarted]);

  const handleTogglePlayFull = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || !audioStarted) return;
    const next = !playFull;
    engine.setPlayFull(next);
    setPlayFull(next);
  }, [audioStarted, playFull]);

  const handleRemoveNext = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || !cueTrack || engine.getIsCrossfading()) return;
    excludedIdsRef.current = [...excludedIdsRef.current, cueTrack.id];
    const cueDeck = engine.getCueDeck();
    await loadCueCandidate(engine, cueDeck, liveTrack);
  }, [cueTrack, liveTrack, loadCueCandidate]);

  const handleEndSet = useCallback(() => {
    if (liveTrack && audioStarted) {
      recordTrackOutcome(liveTrack, "played");
    }
    setLastSetDurationSec(setElapsed);
    engineRef.current?.dispose();
    engineRef.current = null;
    router.push("/summary");
  }, [
    audioStarted,
    liveTrack,
    recordTrackOutcome,
    router,
    setElapsed,
    setLastSetDurationSec,
  ]);

  const handleChangeFilters = useCallback(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
    router.push("/setup");
  }, [router]);

  useEffect(() => {
    if (!audioStarted) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let lastFrame = 0;

    const frame = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      if (now - lastFrame >= 16) {
        lastFrame = now;
        const engine = engineRef.current;
        if (engine) {
          const currentDeck = engine.getActiveDeck();
          const pos = engine.getDeckPosition(currentDeck);
          setLivePos(pos);

          if (setStartMsRef.current && !engine.getIsPaused()) {
            setSetElapsed(Math.floor((Date.now() - setStartMsRef.current) / 1000));
          }

          if (!reducedMotion && !engine.getIsPaused() && liveTrack) {
            const intensity = 0.35 + (liveTrack.energy - 1) * 0.16;
            const pulse = computeBeatPulse(liveTrack.bpm, pos) * intensity;
            containerRef.current?.style.setProperty("--beat", pulse.toFixed(3));
            setLevels(engine.getLevels());
            setFreqBars(engine.getFrequencyBars(28));
          } else {
            containerRef.current?.style.setProperty("--beat", "0");
            if (engine.getIsPaused()) {
              setLevels(ZERO_LEVELS);
            }
          }

          if (engine.shouldAutoCrossfade(DEFAULT_CROSSFADE_SEC)) {
            triggerTransition("played");
          }
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [audioStarted, liveTrack, triggerTransition]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (!audioStarted) {
          void startSet();
        } else {
          void handleTogglePause();
        }
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        if (audioStarted) {
          triggerTransition("skipped");
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [audioStarted, handleTogglePause, startSet, triggerTransition]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const summaryChips = [
    setup.occasion !== "any" ? OCCASION_LABELS[setup.occasion] : "All scenes",
    setup.languages.length > 0
      ? setup.languages.map((l) => LANGUAGE_LABELS[l]).slice(0, 2).join(" / ")
      : "All languages",
    setup.genres.length > 0
      ? setup.genres.map((g) => GENRE_LABELS[g]).slice(0, 2).join(" / ")
      : "All styles",
    setup.mood !== "any" ? MOOD_LABELS[setup.mood] : null,
    CROWD_LABELS[setup.crowd],
  ].filter(Boolean) as string[];

  const triggerAt = liveTrack
    ? playFull
      ? Math.max(0, liveTrack.duration - DEFAULT_CROSSFADE_SEC)
      : liveTrack.outPoint
    : 0;
  const totalCueSpan = liveTrack
    ? Math.max(1, triggerAt - liveTrack.inPoint)
    : 1;
  const remainingSec = liveTrack ? Math.max(0, triggerAt - livePos) : 0;
  const countdownProgress = liveTrack
    ? Math.min(1, Math.max(0, (livePos - liveTrack.inPoint) / totalCueSpan))
    : 0;

  const setProgressPct = Math.min(
    100,
    ((history.length + countdownProgress) / 8) * 100
  );

  const displayedAgentLine = isCrossfading
    ? `Mix ho raha hai — ${cueTrack?.title ?? "agla track"} aa raha hai...`
    : agentReason;

  return (
    <div
      ref={containerRef}
      className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between gap-6 px-4 py-5 sm:px-8 sm:py-7"
    >
      <AmbientBackground
        intensity={liveTrack?.energy ?? 3}
        maxParticles={56}
        isPaused={!audioStarted || isPaused}
        burstKey={burstKey}
      />

      {/* Slim Top Set Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed left-0 right-0 top-0 z-30 h-1 bg-surface"
      >
        <div
          className="h-full bg-gradient-to-r from-[#FFB300] to-[#FF2E88] transition-[width] duration-200 ease-linear"
          style={{ width: `${audioStarted ? Math.max(4, setProgressPct) : 0}%` }}
        />
      </div>

      <Toast message={toastTitle} accentLabel="Naya gaana" />

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 pt-1">
        <span className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg">
          {BRAND.wordmark}
        </span>

        <div className="flex items-center gap-2 rounded-full border border-border bg-surface/90 px-3.5 py-1.5 text-xs backdrop-blur-sm">
          <span className="text-fg">{summaryChips.join(" · ")}</span>
          <button
            type="button"
            onClick={handleChangeFilters}
            className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.12em] text-accent hover:underline"
          >
            Change
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted tabular-nums">
            Set {formatTime(setElapsed)} /{" "}
            {liveTrack ? formatTime(liveTrack.duration) : "0:00"}
          </span>
          <Button
            variant="secondary"
            onClick={handleEndSet}
            aria-label="End party set and view summary"
            className="px-4 py-1.5 text-[11px]"
          >
            Close
          </Button>
        </div>
      </header>

      {errorMsg ? (
        <div
          role="alert"
          className="relative z-10 rounded-xl border border-secondary/50 bg-secondary-soft p-4 text-sm text-fg"
        >
          {errorMsg}
        </div>
      ) : null}

      <PageTransition
        transitionKey={audioStarted ? "decks" : "unlock"}
        className="relative z-10 my-auto flex flex-1 flex-col justify-center"
      >
        {!audioStarted ? (
          <UnlockAudioCard
            filterChips={summaryChips}
            countdownLabel={countdownLabel}
            isLoading={isLoading}
            onStart={() => void startSet()}
          />
        ) : (
          <main className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.65fr_1fr]">
            {/* LIVE Deck */}
            <section
              aria-label={`Live Deck ${activeDeck}`}
              className={`mehfil-beat-card relative flex flex-col justify-between gap-6 overflow-hidden rounded-3xl border border-accent-border bg-surface/95 p-6 backdrop-blur-md sm:p-8 ${
                isCrossfading
                  ? "lg:scale-[0.95] opacity-65"
                  : "z-10 scale-100 opacity-100"
              }`}
            >
              {liveTrack ? (
                <MandalaDisc
                  size="lg"
                  bpm={liveTrack.bpm}
                  energy={liveTrack.energy}
                  bass={levels.bass}
                  isPaused={isPaused}
                  className="absolute right-2 top-6 -z-0 sm:right-6 sm:top-4"
                />
              ) : null}

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                    LIVE · Deck {activeDeck}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-muted">
                  <span>{liveTrack ? GENRE_LABELS[liveTrack.genre] : ""}</span>
                  <span>·</span>
                  <span>
                    {liveTrack ? LANGUAGE_LABELS[liveTrack.language] : ""}
                  </span>
                  <span>·</span>
                  <span className="mehfil-beat-chip rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent tabular-nums">
                    {liveTrack?.bpm} BPM
                  </span>
                  <span>·</span>
                  <span>E{liveTrack?.energy}</span>
                </div>
              </div>

              {liveTrack ? (
                <>
                  <div
                    key={liveTrack.id}
                    className="mehfil-fade-up relative z-10"
                  >
                    <h1 className="font-display text-[clamp(2.5rem,7vw,6rem)] font-extrabold leading-[0.94] tracking-tight bg-gradient-to-r from-[#FFF4E6] via-[#FFE2A8] to-[#FFB300] bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(255,179,0,0.22)]">
                      {liveTrack.title}
                    </h1>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted sm:text-base">
                      <span className="font-medium text-fg/90">
                        {liveTrack.artist}
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted/80">
                        License: {liveTrack.license}
                      </span>
                    </div>
                  </div>

                  <div className="relative z-10">
                    <WaveformCanvas
                      peaks={liveTrack.peaks}
                      duration={liveTrack.duration}
                      position={livePos}
                      inPoint={liveTrack.inPoint}
                      outPoint={liveTrack.outPoint}
                      ignoreOutPoint={playFull}
                      frequencyBars={freqBars}
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <Skeleton className="h-14 w-3/4" />
                  <Skeleton className="h-28 w-full" />
                </div>
              )}

              <div className="relative z-10 space-y-4 border-t border-border pt-4">
                <AgentBar
                  key={displayedAgentLine}
                  message={displayedAgentLine}
                  isPaused={isPaused}
                />

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="primary"
                    onClick={() => void handleTogglePause()}
                    aria-label={isPaused ? "Resume playback" : "Pause playback"}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      className="h-3.5 w-3.5 fill-current"
                    >
                      {isPaused ? (
                        <path d="M4 2.5 L13.5 8 L4 13.5 Z" />
                      ) : (
                        <>
                          <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
                          <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
                        </>
                      )}
                    </svg>
                    <span>{isPaused ? "Chalao" : "Roko"}</span>
                  </Button>

                  <Button
                    variant="secondary"
                    onClick={() => triggerTransition("skipped")}
                    disabled={isCrossfading || !cueTrack}
                    aria-label="Skip current track and crossfade to next"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      className="h-3.5 w-3.5 fill-current"
                    >
                      <path d="M2 3 L8.5 8 L2 13 Z M8.5 3 L15 8 L8.5 13 Z" />
                    </svg>
                    <span>Skip</span>
                  </Button>

                  <Button
                    variant="secondary"
                    aria-pressed={playFull}
                    onClick={handleTogglePlayFull}
                    className={
                      playFull
                        ? "border-accent bg-accent-soft text-accent shadow-[0_0_18px_rgba(255,179,0,0.24)]"
                        : ""
                    }
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      className="h-3.5 w-3.5 stroke-current"
                      fill="none"
                      strokeWidth="1.7"
                    >
                      <circle cx="8" cy="8" r="5.5" />
                      <path d="M8 5.2 V8.2 L10.2 9.5" strokeLinecap="round" />
                    </svg>
                    <span>Play Full</span>
                  </Button>
                </div>
              </div>
            </section>

            {/* CUEING Deck */}
            <aside
              key={cueSlideKey}
              aria-label={`Cueing Deck ${activeDeck === "A" ? "B" : "A"}`}
              className={`mehfil-cue-enter flex flex-col justify-between gap-4 rounded-3xl border border-border bg-surface/65 p-4 backdrop-blur-sm transition-all duration-500 ease-in-out sm:p-6 ${
                isCrossfading
                  ? "z-20 scale-[1.03] border-accent-border opacity-100 shadow-[0_0_32px_rgba(255,179,0,0.2)] lg:translate-x-0 lg:rotate-0"
                  : "opacity-85 lg:-translate-x-2 lg:rotate-[1.2deg] lg:scale-[0.95]"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="font-mono text-xs uppercase tracking-[0.18em] text-secondary-text">
                      CUEING · Deck {activeDeck === "A" ? "B" : "A"}
                    </span>
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted tabular-nums">
                      {cueTrack ? `${cueTrack.bpm} BPM · E${cueTrack.energy}` : "..."}
                    </p>
                  </div>

                  <CountdownRing
                    remainingSec={remainingSec}
                    progress={countdownProgress}
                  />
                </div>

                {cueTrack ? (
                  <div className="space-y-3">
                    <div>
                      <h2 className="font-display text-2xl font-bold leading-[1.04] tracking-tight text-fg sm:text-3xl">
                        {cueTrack.title}
                      </h2>
                      <p className="mt-1 text-xs text-muted sm:text-sm">
                        {cueTrack.artist} · {cueTrack.license}
                      </p>
                      <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                        {LANGUAGE_LABELS[cueTrack.language]} ·{" "}
                        {GENRE_LABELS[cueTrack.genre]}
                      </p>
                    </div>

                    <WaveformCanvas
                      peaks={cueTrack.peaks}
                      duration={cueTrack.duration}
                      position={cueTrack.inPoint}
                      inPoint={cueTrack.inPoint}
                      outPoint={cueTrack.outPoint}
                      ignoreOutPoint={false}
                      dimmed
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Skeleton className="h-8 w-2/3" />
                    <Skeleton className="h-14 w-full" />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5 border-t border-border pt-4">
                <Button
                  variant="secondary"
                  onClick={() => void handleRemoveNext()}
                  disabled={isCrossfading || !cueTrack}
                  className="flex-1 px-4 py-2"
                >
                  Remove Next
                </Button>
                <Button
                  variant="secondary"
                  showArrow
                  onClick={() => triggerTransition("played")}
                  disabled={isCrossfading || !cueTrack}
                  aria-label="Crossfade to queued track now"
                  className="flex-1 border-accent-border bg-accent-soft px-4 py-2 text-accent"
                >
                  Play Next
                </Button>
              </div>
            </aside>
          </main>
        )}
      </PageTransition>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
        <span>Space: Roko / Chalao · →: Skip</span>
        <span>{history.length} gaane mixed</span>
      </footer>
    </div>
  );
}
