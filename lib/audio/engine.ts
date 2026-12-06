import type { DeckId, Track } from "../types.ts";

export const DEFAULT_CROSSFADE_SEC = 5;

export type AudioLevels = {
  bass: number;
  mid: number;
  treble: number;
  overall: number;
};

export function computeSimulatedLevels(
  bpm: number,
  timeSec: number
): AudioLevels {
  const safeBpm = Math.max(40, bpm || 120);
  const beatSec = 60 / safeBpm;
  const phase = (timeSec % beatSec) / beatSec;
  const subPhase = ((timeSec * 2) % beatSec) / beatSec;

  const bass = Math.pow(Math.max(0, 1 - phase * 1.9), 1.5) * 0.85 + 0.1;
  const mid = Math.pow(Math.max(0, 1 - subPhase * 1.6), 1.4) * 0.65 + 0.12;
  const treble =
    (0.5 + 0.5 * Math.sin(timeSec * (safeBpm / 60) * Math.PI * 4)) * 0.48 +
    0.1;
  const overall = Math.min(1, bass * 0.45 + mid * 0.35 + treble * 0.2);

  return {
    bass: Number(Math.min(1, bass).toFixed(3)),
    mid: Number(Math.min(1, mid).toFixed(3)),
    treble: Number(Math.min(1, treble).toFixed(3)),
    overall: Number(overall.toFixed(3)),
  };
}

export function computeFrequencyLevels(
  bins: Uint8Array,
  fallback?: { bpm: number; timeSec: number; isPlaying: boolean }
): AudioLevels {
  if (bins.length === 0) {
    return fallback?.isPlaying
      ? computeSimulatedLevels(fallback.bpm, fallback.timeSec)
      : { bass: 0, mid: 0, treble: 0, overall: 0 };
  }

  const avgRange = (start: number, end: number) => {
    const clampedEnd = Math.min(bins.length, end);
    if (clampedEnd <= start) return 0;
    let sum = 0;
    for (let i = start; i < clampedEnd; i++) {
      sum += bins[i];
    }
    return sum / ((clampedEnd - start) * 255);
  };

  const bass = avgRange(0, 6);
  const mid = avgRange(6, 36);
  const treble = avgRange(36, 96);
  const overall = Math.min(1, bass * 0.45 + mid * 0.35 + treble * 0.2);

  if (overall < 0.004 && fallback?.isPlaying) {
    return computeSimulatedLevels(fallback.bpm, fallback.timeSec);
  }

  return {
    bass: Number(bass.toFixed(3)),
    mid: Number(mid.toFixed(3)),
    treble: Number(treble.toFixed(3)),
    overall: Number(overall.toFixed(3)),
  };
}

export function computeBeatPulse(bpm: number, positionSec: number): number {
  const safeBpm = Math.max(40, bpm || 120);
  const beatSec = 60 / safeBpm;
  const phase = (Math.max(0, positionSec) % beatSec) / beatSec;
  return Number(Math.pow(Math.max(0, 1 - phase * 2.1), 1.6).toFixed(3));
}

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
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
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

      const master = this.ctx.createGain();
      master.gain.setValueAtTime(1, this.ctx.currentTime);

      const analyser = this.ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;

      master.connect(analyser);
      analyser.connect(this.ctx.destination);

      this.masterGain = master;
      this.analyser = analyser;
      this.freqData = new Uint8Array(analyser.frequencyBinCount);

      (["A", "B"] as const).forEach((id) => {
        const gain = this.ctx!.createGain();
        gain.gain.setValueAtTime(id === this.activeDeck ? 1 : 0, this.ctx!.currentTime);
        gain.connect(master);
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

  getLevels(): AudioLevels {
    const active = this.decks[this.activeDeck];
    const isPlaying =
      !this.isPaused && active.startedAtContextTime !== null;
    const fallback = {
      bpm: active.track?.bpm ?? 120,
      timeSec: this.getDeckPosition(this.activeDeck),
      isPlaying,
    };

    if (!this.analyser || !this.freqData || !isPlaying) {
      return computeFrequencyLevels(new Uint8Array(0), fallback);
    }

    try {
      this.analyser.getByteFrequencyData(this.freqData);
      return computeFrequencyLevels(this.freqData, fallback);
    } catch {
      return computeSimulatedLevels(fallback.bpm, fallback.timeSec);
    }
  }

  getFrequencyBars(barCount = 28): number[] {
    const levels = this.getLevels();
    const active = this.decks[this.activeDeck];
    const isPlaying =
      !this.isPaused && active.startedAtContextTime !== null;

    if (!isPlaying) {
      return Array.from({ length: barCount }, () => 0.05);
    }

    if (this.freqData) {
      let sum = 0;
      for (let i = 0; i < this.freqData.length; i++) sum += this.freqData[i];
      if (sum > 0) {
        const bars: number[] = [];
        const usable = Math.min(72, this.freqData.length);
        const step = Math.max(1, Math.floor(usable / barCount));
        for (let i = 0; i < barCount; i++) {
          const idx = Math.min(usable - 1, i * step);
          bars.push(Math.max(0.06, this.freqData[idx] / 255));
        }
        return bars;
      }
    }

    // Simulated spectrum fallback when analyser is silent/CORS-restricted
    return Array.from({ length: barCount }, (_, i) => {
      const ratio = i / Math.max(1, barCount - 1);
      const band =
        ratio < 0.3
          ? levels.bass
          : ratio < 0.7
            ? levels.mid
            : levels.treble;
      const wave = 0.72 + 0.28 * Math.sin(i * 1.1 + levels.overall * 8);
      return Math.max(0.08, Math.min(1, band * wave));
    });
  }

  dispose(): void {
    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.stopDeckSource("A");
    this.stopDeckSource("B");
    this.masterGain?.disconnect();
    this.analyser?.disconnect();
    this.masterGain = null;
    this.analyser = null;
    this.freqData = null;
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
