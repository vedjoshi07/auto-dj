"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { WaveformCanvas } from "@/components/WaveformCanvas";
import { selectNext } from "@/lib/agent/selector";
import {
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

export function PlayerConsole() {
  const router = useRouter();
  const setup = useDjStore((s) => s.setup);
  const history = useDjStore((s) => s.history);
  const recordTrackOutcome = useDjStore((s) => s.recordTrackOutcome);

  const engineRef = useRef<DualDeckEngine | null>(null);
  const excludedIdsRef = useRef<string[]>([]);

  const [audioStarted, setAudioStarted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isCrossfading, setIsCrossfading] = useState(false);
  const [playFull, setPlayFull] = useState(false);

  const [activeDeck, setActiveDeck] = useState<DeckId>("A");
  const [liveTrack, setLiveTrack] = useState<Track | null>(null);
  const [cueTrack, setCueTrack] = useState<Track | null>(null);
  const [agentReason, setAgentReason] = useState<string>(
    "Tap Start the party — pehla track ready hai."
  );

  const [livePos, setLivePos] = useState(0);
  const [setElapsed, setSetElapsed] = useState(0);
  const setStartMsRef = useRef<number | null>(null);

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

      engine.crossfade(DEFAULT_CROSSFADE_SEC, (newActiveDeck) => {
        setActiveDeck(newActiveDeck);
        setLiveTrack(incomingTrack);
        setLivePos(incomingTrack.inPoint);
        setIsCrossfading(false);

        const nextCueDeck: DeckId = newActiveDeck === "A" ? "B" : "A";
        void loadCueCandidate(engine, nextCueDeck, incomingTrack);
      });
    },
    [cueTrack, liveTrack, loadCueCandidate, recordTrackOutcome]
  );

  const startSet = useCallback(async () => {
    if (isLoading) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const engine = engineRef.current ?? new DualDeckEngine();
      engineRef.current = engine;
      await engine.resumeOnGesture();

      const firstChoice = selectNext(setup, [], {
        excludeIds: excludedIdsRef.current,
      });
      const loadedLive = await engine.loadTrack(
        "A",
        firstChoice.track,
        trackSource.resolveAudioUrl(firstChoice.track)
      );

      engine.startAt("A", loadedLive.inPoint, 1);
      setActiveDeck("A");
      setLiveTrack(loadedLive);
      setLivePos(loadedLive.inPoint);
      setAudioStarted(true);
      setIsPaused(false);
      setStartMsRef.current = Date.now();

      await loadCueCandidate(engine, "B", loadedLive);
      setAgentReason(firstChoice.reason);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not start Web Audio playback."
      );
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, loadCueCandidate, setup]);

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
    engineRef.current?.dispose();
    engineRef.current = null;
    router.push("/summary");
  }, [audioStarted, liveTrack, recordTrackOutcome, router]);

  const handleChangeFilters = useCallback(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
    router.push("/setup");
  }, [router]);

  useEffect(() => {
    if (!audioStarted) return;
    const id = setInterval(() => {
      const engine = engineRef.current;
      if (!engine) return;
      const currentDeck = engine.getActiveDeck();
      const pos = engine.getDeckPosition(currentDeck);
      setLivePos(pos);

      if (setStartMsRef.current && !engine.getIsPaused()) {
        setSetElapsed(Math.floor((Date.now() - setStartMsRef.current) / 1000));
      }

      if (engine.shouldAutoCrossfade(DEFAULT_CROSSFADE_SEC)) {
        triggerTransition("played");
      }
    }, 100);

    return () => clearInterval(id);
  }, [audioStarted, triggerTransition]);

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
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const summaryParts = [
    setup.occasion !== "any" ? OCCASION_LABELS[setup.occasion] : "All scenes",
    setup.languages.length > 0
      ? setup.languages.map((l) => LANGUAGE_LABELS[l]).slice(0, 2).join(" / ")
      : "All languages",
    setup.genres.length > 0
      ? setup.genres.map((g) => GENRE_LABELS[g]).slice(0, 2).join(" / ")
      : "All styles",
    setup.mood !== "any" ? MOOD_LABELS[setup.mood] : null,
    CROWD_LABELS[setup.crowd],
  ].filter(Boolean);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between gap-6 px-4 py-5 sm:px-8 sm:py-7">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <span className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg">
          {BRAND.wordmark}
        </span>

        <div className="flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs">
          <span className="text-fg">{summaryParts.join(" · ")}</span>
          <button
            type="button"
            onClick={handleChangeFilters}
            className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.12em] text-accent hover:underline"
          >
            Change
          </button>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted tabular-nums">
            Set {formatTime(setElapsed)} /{" "}
            {liveTrack ? formatTime(liveTrack.duration) : "0:00"}
          </span>
          <button
            type="button"
            onClick={handleEndSet}
            aria-label="End party set and view summary"
            className="cursor-pointer rounded-full border border-border px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:border-secondary-text/60 hover:text-fg"
          >
            Close
          </button>
        </div>
      </header>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-secondary/50 bg-secondary-soft p-4 text-sm text-fg"
        >
          {errorMsg}
        </div>
      ) : null}

      {!audioStarted ? (
        <section className="my-auto flex flex-col items-center justify-center gap-6 rounded-3xl border border-accent-border bg-surface p-8 text-center sm:p-14">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-secondary-text">
            Decks Tayyar Hain · {summaryParts.join(" / ")}
          </p>
          <h1 className="font-display text-5xl font-extrabold tracking-tight text-fg sm:text-7xl">
            Chalo, Start Karein?
          </h1>
          <p className="max-w-md text-sm text-muted sm:text-base">
            Ek tap se audio unlock hoga — Deck A pe pehla gaana bajega aur Deck
            B agle track ko ready rakhega.
          </p>
          <button
            type="button"
            onClick={() => void startSet()}
            disabled={isLoading}
            className="cursor-pointer rounded-full bg-accent px-9 py-4 text-sm font-bold uppercase tracking-[0.14em] text-[#14080C] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
          >
            {isLoading ? "Decks Load Ho Rahe..." : "Start the party →"}
          </button>
        </section>
      ) : (
        <main className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
          <section
            aria-label={`Live Deck ${activeDeck}`}
            className="flex flex-col justify-between gap-6 rounded-3xl border border-accent-border bg-surface p-6 shadow-[0_0_40px_rgba(255,179,0,0.08)] sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                  LIVE · Deck {activeDeck}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-muted">
                <span>
                  {liveTrack ? GENRE_LABELS[liveTrack.genre] : ""}
                </span>
                <span>·</span>
                <span>
                  {liveTrack ? LANGUAGE_LABELS[liveTrack.language] : ""}
                </span>
                <span>·</span>
                <span className="tabular-nums">{liveTrack?.bpm} BPM</span>
                <span>·</span>
                <span>E{liveTrack?.energy}</span>
              </div>
            </div>

            {liveTrack ? (
              <>
                <div>
                  <h1 className="font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-fg sm:text-6xl">
                    {liveTrack.title}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-muted sm:text-base">
                    <span>{liveTrack.artist}</span>
                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted/80">
                      License: {liveTrack.license}
                    </span>
                  </div>
                </div>

                <WaveformCanvas
                  peaks={liveTrack.peaks}
                  duration={liveTrack.duration}
                  position={livePos}
                  inPoint={liveTrack.inPoint}
                  outPoint={liveTrack.outPoint}
                  ignoreOutPoint={playFull}
                />
              </>
            ) : null}

            <div className="space-y-4 border-t border-border pt-4">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-[#14080C]/75 px-4 py-3">
                <p className="font-mono text-xs text-fg sm:text-sm">
                  <span className="mr-2 text-accent">MEHFIL //</span>
                  {isCrossfading
                    ? `Mix ho raha hai — ${cueTrack?.title ?? "agla track"} aa raha hai...`
                    : agentReason}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleTogglePause()}
                  aria-label={isPaused ? "Resume playback" : "Pause playback"}
                  className="cursor-pointer rounded-full bg-accent px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#14080C]"
                >
                  {isPaused ? "Chalao (Resume)" : "Roko (Pause)"}
                </button>

                <button
                  type="button"
                  onClick={() => triggerTransition("skipped")}
                  disabled={isCrossfading || !cueTrack}
                  aria-label="Skip current track and crossfade to next"
                  className="cursor-pointer rounded-full border border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-fg transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  Skip
                </button>

                <button
                  type="button"
                  aria-pressed={playFull}
                  onClick={handleTogglePlayFull}
                  className={`cursor-pointer rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                    playFull
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border text-muted hover:border-fg/40 hover:text-fg"
                  }`}
                >
                  Play Full
                </button>
              </div>
            </div>
          </section>

          <aside
            aria-label={`Cueing Deck ${activeDeck === "A" ? "B" : "A"}`}
            className="flex flex-col justify-between gap-5 rounded-3xl border border-border bg-surface/65 p-5 opacity-90 sm:p-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-secondary-text">
                  CUEING · Deck {activeDeck === "A" ? "B" : "A"}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted tabular-nums">
                  {cueTrack ? `${cueTrack.bpm} BPM · E${cueTrack.energy}` : "..."}
                </span>
              </div>

              {cueTrack ? (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display text-3xl font-bold leading-[1.02] tracking-tight text-fg">
                      {cueTrack.title}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {cueTrack.artist} · {cueTrack.license}
                    </p>
                    <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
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
                <p className="text-sm text-muted">Agla track cue ho raha hai...</p>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => void handleRemoveNext()}
                disabled={isCrossfading || !cueTrack}
                className="cursor-pointer rounded-full border border-border px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted transition-colors hover:border-secondary-text/60 hover:text-fg disabled:opacity-40"
              >
                Remove Next
              </button>
              <button
                type="button"
                onClick={() => triggerTransition("played")}
                disabled={isCrossfading || !cueTrack}
                aria-label="Crossfade to queued track now"
                className="cursor-pointer rounded-full border border-accent-border bg-accent-soft px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent transition-colors hover:bg-accent hover:text-[#14080C] disabled:opacity-40"
              >
                Play Next →
              </button>
            </div>
          </aside>
        </main>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
        <span>Space: Roko / Chalao · →: Skip</span>
        <span>{history.length} gaane mixed</span>
      </footer>
    </div>
  );
}
