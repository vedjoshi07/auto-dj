import { formatTime } from "../audio/engine.ts";
import { filterTracks, trackSource } from "../audio/track-source.ts";
import { GENRE_LABELS } from "../labels.ts";
import type {
  CrowdMode,
  PlayHistoryEntry,
  SetupSelection,
  Track,
} from "../types.ts";

export type AgentSelection = {
  track: Track;
  reason: string;
};

const ENERGY_CURVES: Record<CrowdMode, readonly number[]> = {
  "warm-up": [1, 2, 2, 3, 3, 2, 2, 1],
  peak: [3, 4, 5, 5, 4, 5, 4, 4],
  "cool-down": [3, 3, 2, 2, 1, 1, 2, 1],
};

export function getTargetEnergy(crowd: CrowdMode, stepIndex: number): number {
  const curve = ENERGY_CURVES[crowd];
  return curve[stepIndex % curve.length];
}

function buildHinglishReason(params: {
  next: Track;
  prev: Track | undefined;
  crowd: CrowdMode;
  widened: boolean;
}): string {
  const { next, prev, crowd, widened } = params;
  const genreName = GENRE_LABELS[next.genre];

  if (!prev) {
    return `Mehfil shuru — ${genreName} at ${next.bpm} BPM.`;
  }

  const cutAt = formatTime(prev.outPoint);

  if (next.genre === "garba" || next.genre === "bhangra") {
    return `Dhol garam hai, ${cutAt} pe cut — ${next.bpm} BPM pe full energy.`;
  }
  if (next.energy > prev.energy) {
    return `Crowd garam hai, ${cutAt} pe tempo badha raha hoon (${next.bpm} BPM).`;
  }
  if (next.energy < prev.energy || crowd === "cool-down") {
    return `Thoda cool down at ${cutAt}, aaram se (${next.bpm} BPM).`;
  }
  if (widened) {
    return `${cutAt} pe vibe fresh rakhne ke liye ${next.bpm} BPM mix in kiya.`;
  }
  return `Hook aa raha hai (${cutAt}), next ${next.bpm} BPM track cue kiya.`;
}

/** Rule-based selector matching occasion, multi-select languages/genres, mood, and crowd energy curves. */
export function selectNext(
  setup: SetupSelection,
  history: readonly PlayHistoryEntry[],
  options?: {
    catalog?: readonly Track[];
    excludeIds?: readonly string[];
  }
): AgentSelection {
  const catalog = options?.catalog ?? trackSource.listTracks();
  const excluded = new Set(options?.excludeIds ?? []);
  const playedIds = new Set(history.map((h) => h.track.id));
  const lastTrack =
    history.length > 0 ? history[history.length - 1].track : undefined;
  const targetEnergy = getTargetEnergy(setup.crowd, history.length);

  // Progressive fallback: strict -> drop mood -> drop occasion -> drop genres -> full catalog
  const strict = filterTracks(catalog, setup);
  const relaxedMood = filterTracks(catalog, {
    occasion: setup.occasion,
    languages: setup.languages,
    genres: setup.genres,
  });
  const relaxedOccasion = filterTracks(catalog, {
    languages: setup.languages,
    genres: setup.genres,
  });
  const relaxedGenres = filterTracks(catalog, {
    languages: setup.languages,
  });

  let widened = false;
  let pool = strict.filter((t) => !playedIds.has(t.id) && !excluded.has(t.id));

  if (pool.length === 0) {
    widened = true;
    pool = relaxedMood.filter((t) => !playedIds.has(t.id) && !excluded.has(t.id));
  }
  if (pool.length === 0) {
    pool = relaxedOccasion.filter(
      (t) => !playedIds.has(t.id) && !excluded.has(t.id)
    );
  }
  if (pool.length === 0) {
    pool = relaxedGenres.filter(
      (t) => !playedIds.has(t.id) && !excluded.has(t.id)
    );
  }
  if (pool.length === 0) {
    pool = catalog.filter((t) => !playedIds.has(t.id) && !excluded.has(t.id));
  }
  if (pool.length === 0) {
    pool = (strict.length > 0 ? strict : catalog).filter(
      (t) => t.id !== lastTrack?.id && !excluded.has(t.id)
    );
  }
  if (pool.length === 0) {
    pool = [...catalog];
  }

  const nonSameArtist = lastTrack
    ? pool.filter((t) => t.artist !== lastTrack.artist)
    : pool;
  const candidates = nonSameArtist.length > 0 ? nonSameArtist : pool;

  let best = candidates[0];
  let bestScore = -Infinity;

  for (const candidate of candidates) {
    let score = 0;

    // Score closeness to target crowd energy curve
    const energyDiff = Math.abs(candidate.energy - targetEnergy);
    score += (5 - energyDiff) * 10;

    // For Garba and Bhangra, strongly prefer higher BPM
    if (candidate.genre === "garba" || candidate.genre === "bhangra") {
      score += (candidate.bpm - 95) * 0.65;
    }

    // Reward smooth BPM transition when not switching into high-BPM folk rhythms
    if (lastTrack) {
      const bpmDiff = Math.abs(candidate.bpm - lastTrack.bpm);
      score += Math.max(0, 10 - bpmDiff * 0.45);
    }

    if (setup.mood !== "any" && candidate.mood.includes(setup.mood)) {
      score += 6;
    }

    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return {
    track: best,
    reason: buildHinglishReason({
      next: best,
      prev: lastTrack,
      crowd: setup.crowd,
      widened,
    }),
  };
}
