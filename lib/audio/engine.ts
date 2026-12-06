import type { DeckId, Track } from "../types.ts";

export const DEFAULT_CROSSFADE_SEC = 5;

export function clampCueRange(
  inPoint: number,
  outPoint: number,
  duration: number
): { inPoint: number; outPoint: number } {
  const safeDuration = Math.max(1, duration);
  const safeIn = Math.max(0, Math.min(inPoint, safeDuration - 1));
  const safeOut = Math.max(safeIn + 1, Math.min(outPoint, safeDuration));
  return { inPoint: safeIn, outPoint: safeOut };
}

export function shouldTriggerCrossfade(params: {
  positionSec: number;
  outPoint: number;
  duration: number;
  ignoreOutPoint: boolean;
  crossfadeSec: number;
  isCrossfading: boolean;
}): boolean {
  if (params.isCrossfading) return false;
  const triggerAt = params.ignoreOutPoint
    ? Math.max(0, params.duration - params.crossfadeSec)
    : params.outPoint;
  return params.positionSec >= triggerAt;
}

export function computeDeckPosition(params: {
  contextTime: number;
  startedAtContextTime: number | null;
  startOffsetSec: number;
  duration: number;
}): number {
  if (params.startedAtContextTime === null) {
    return params.startOffsetSec;
  }
  const elapsed = Math.max(0, params.contextTime - params.startedAtContextTime);
  return Math.min(params.duration, params.startOffsetSec + elapsed);
}

export function computeCrossfadeWindow(
  now: number,
  durationSec: number
): { startTime: number; endTime: number; effectiveDuration: number } {
  const effectiveDuration = Math.max(0.25, durationSec);
  return {
    startTime: now,
    endTime: now + effectiveDuration,
    effectiveDuration,
  };
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/** Fallback peak extraction when a Track does not carry precomputed peaks. */
export function computePeaksFromChannelData(
  channelData: Float32Array,
  barCount = 96
): number[] {
  if (channelData.length === 0 || barCount <= 0) return [];
  const blockSize = Math.max(1, Math.floor(channelData.length / barCount));
  const peaks: number[] = [];
  let max = 0.01;

  for (let b = 0; b < barCount; b++) {
    const start = b * blockSize;
    const end = b === barCount - 1 ? channelData.length : start + blockSize;
    let peak = 0;
    for (let i = start; i < end; i++) {
      const v = Math.abs(channelData[i]);
      if (v > peak) peak = v;
    }
    peaks.push(peak);
    if (peak > max) max = peak;
  }

  return peaks.map((p) => Number(Math.max(0.1, p / max).toFixed(3)));
}

type DeckInternal = {
  gainNode: GainNode | null;
  sourceNode: AudioBufferSourceNode | null;
  buffer: AudioBuffer | null;
  track: Track | null;
  startedAtContextTime: number | null;
  startOffsetSec: number;
};

function createEmptyDeck(): DeckInternal {
  return {
    gainNode: null,
    sourceNode: null,
    buffer: null,
    track: null,
    startedAtContextTime: null,
    startOffsetSec: 0,
  };
}

/** Dual-deck Web Audio API playback and linear crossfade engine. */
export class DualDeckEngine {
  private ctx: AudioContext | null = null;
  private decks: Record<DeckId, DeckInternal> = {
    A: createEmptyDeck(),
    B: createEmptyDeck(),
  };
  private bufferCache = new Map<string, AudioBuffer>();
  private activeDeck: DeckId = "A";
  private isCrossfading = false;
  private isPaused = false;
  private ignoreOutPoint = false;
  private fadeTimer: ReturnType<typeof setTimeout> | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      (["A", "B"] as const).forEach((id) => {
        const gain = this.ctx!.createGain();
        gain.gain.setValueAtTime(id === this.activeDeck ? 1 : 0, this.ctx!.currentTime);
        gain.connect(this.ctx!.destination);
        this.decks[id].gainNode = gain;
      });
    }
    return this.ctx;
  }

  /** Resume AudioContext on first user interaction to satisfy browser autoplay policy. */
  async resumeOnGesture(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    this.isPaused = false;
  }

  async pause(): Promise<void> {
    if (!this.ctx) return;
    if (this.ctx.state === "running") {
      await this.ctx.suspend();
    }
    this.isPaused = true;
  }

  async togglePause(): Promise<boolean> {
    if (this.isPaused) {
      await this.resumeOnGesture();
      return false;
    }
    await this.pause();
    return true;
  }

  getActiveDeck(): DeckId {
    return this.activeDeck;
  }

  getCueDeck(): DeckId {
    return this.activeDeck === "A" ? "B" : "A";
  }

  getIsCrossfading(): boolean {
    return this.isCrossfading;
  }

  getIsPaused(): boolean {
    return this.isPaused;
  }

  getIgnoreOutPoint(): boolean {
    return this.ignoreOutPoint;
  }

  setPlayFull(value: boolean): void {
    this.ignoreOutPoint = value;
  }

  async loadTrack(deckId: DeckId, track: Track, audioUrl?: string): Promise<Track> {
    const ctx = this.ensureContext();
    const url = audioUrl ?? track.src;

    let buffer = this.bufferCache.get(url);
    if (!buffer) {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch track audio (${res.status}): ${url}`);
      }
      const arr = await res.arrayBuffer();
      buffer = await ctx.decodeAudioData(arr);
      this.bufferCache.set(url, buffer);
    }

    const deck = this.decks[deckId];
    deck.buffer = buffer;
    deck.track = {
      ...track,
      duration: track.duration || buffer.duration,
      peaks:
        track.peaks && track.peaks.length > 0
          ? track.peaks
          : computePeaksFromChannelData(buffer.getChannelData(0)),
    };
    deck.startOffsetSec = clampCueRange(
      track.inPoint,
      track.outPoint,
      deck.track.duration
    ).inPoint;
    deck.startedAtContextTime = null;
    return deck.track;
  }

  private stopDeckSource(deckId: DeckId): void {
    const deck = this.decks[deckId];
    if (deck.sourceNode) {
      try {
        deck.sourceNode.stop();
        deck.sourceNode.disconnect();
      } catch {
        // Ignore already-stopped source nodes
      }
      deck.sourceNode = null;
    }
  }

  startAt(deckId: DeckId, inPointSec?: number, initialGain = 1): void {
    const ctx = this.ensureContext();
    const deck = this.decks[deckId];
    if (!deck.buffer || !deck.gainNode || !deck.track) return;

    this.stopDeckSource(deckId);

    const { inPoint } = clampCueRange(
      inPointSec ?? deck.track.inPoint,
      deck.track.outPoint,
      deck.buffer.duration
    );

    const source = ctx.createBufferSource();
    source.buffer = deck.buffer;
    source.connect(deck.gainNode);

    const now = ctx.currentTime;
    deck.gainNode.gain.cancelScheduledValues(now);
    deck.gainNode.gain.setValueAtTime(initialGain, now);
    source.start(now, inPoint);

    deck.sourceNode = source;
    deck.startOffsetSec = inPoint;
    deck.startedAtContextTime = now;
  }

  crossfade(
    durationSec = DEFAULT_CROSSFADE_SEC,
    onComplete?: (newActiveDeck: DeckId) => void
  ): void {
    if (this.isCrossfading) return;
    const ctx = this.ensureContext();
    const outgoingId = this.activeDeck;
    const incomingId = this.getCueDeck();
    const outgoing = this.decks[outgoingId];
    const incoming = this.decks[incomingId];

    if (!incoming.buffer || !incoming.track || !incoming.gainNode || !outgoing.gainNode) {
      return;
    }

    this.isCrossfading = true;
    this.ignoreOutPoint = false;

    const { startTime, endTime, effectiveDuration } = computeCrossfadeWindow(
      ctx.currentTime,
      durationSec
    );

    // Start incoming deck silently at its IN point, then linear-ramp gains.
    this.startAt(incomingId, incoming.track.inPoint, 0);

    outgoing.gainNode.gain.cancelScheduledValues(startTime);
    outgoing.gainNode.gain.setValueAtTime(outgoing.gainNode.gain.value, startTime);
    outgoing.gainNode.gain.linearRampToValueAtTime(0, endTime);

    incoming.gainNode.gain.cancelScheduledValues(startTime);
    incoming.gainNode.gain.setValueAtTime(0, startTime);
    incoming.gainNode.gain.linearRampToValueAtTime(1, endTime);

    if (this.fadeTimer) clearTimeout(this.fadeTimer);
    this.fadeTimer = setTimeout(() => {
      this.stopDeckSource(outgoingId);
      outgoing.startedAtContextTime = null;
      this.activeDeck = incomingId;
      this.isCrossfading = false;
      onComplete?.(incomingId);
    }, effectiveDuration * 1000 + 60);
  }

  getDeckPosition(deckId: DeckId): number {
    const deck = this.decks[deckId];
    if (!deck.track) return 0;
    const ctxTime = this.ctx ? this.ctx.currentTime : 0;
    return computeDeckPosition({
      contextTime: ctxTime,
      startedAtContextTime: deck.startedAtContextTime,
      startOffsetSec: deck.startOffsetSec,
      duration: deck.track.duration,
    });
  }

  shouldAutoCrossfade(crossfadeSec = DEFAULT_CROSSFADE_SEC): boolean {
    if (this.isPaused || this.isCrossfading) return false;
    const active = this.decks[this.activeDeck];
    if (!active.track || active.startedAtContextTime === null) return false;
    return shouldTriggerCrossfade({
      positionSec: this.getDeckPosition(this.activeDeck),
      outPoint: active.track.outPoint,
      duration: active.track.duration,
      ignoreOutPoint: this.ignoreOutPoint,
      crossfadeSec,
      isCrossfading: this.isCrossfading,
    });
  }

  dispose(): void {
    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.stopDeckSource("A");
    this.stopDeckSource("B");
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.decks = { A: createEmptyDeck(), B: createEmptyDeck() };
    this.isCrossfading = false;
    this.isPaused = false;
    this.ignoreOutPoint = false;
  }
}
