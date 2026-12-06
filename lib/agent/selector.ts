import { formatTime } from "../audio/engine.ts";
import { filterTracks, trackSource } from "../audio/track-source.ts";
import type {
  CrowdVibe,
  PlayHistoryEntry,
  SetupSelection,
  Track,
} from "../types.ts";

export type AgentSelection = {
  track: Track;
  reason: string;
};

const ENERGY_CURVES: Record<CrowdVibe, readonly number[]> = {
  "Warm-Up": [1, 2, 2, 3, 3, 3, 2, 2],
  "Peak-Time": [2, 3, 4, 5, 5, 4, 4, 3],
  Afterhours: [3, 4, 3, 2, 2, 1, 2, 1],
};

export function getTargetEnergy(crowd: CrowdVibe, stepIndex: number): number {
  const curve = ENERGY_CURVES[crowd];
  return curve[stepIndex % curve.length];
}

function buildReason(params: {
  next: Track;
  prev: Track | undefined;
  targetEnergy: number;
  widened: boolean;
}): string {
  const { next, prev, widened } = params;
  if (!prev) {
    return `Opening on ${next.genre} at ${next.bpm} BPM (${next.mood[0].toLowerCase()}).`;
  }

  const cutAt = formatTime(prev.outPoint);
  if (next.energy > prev.energy) {
    return `Cutting at ${cutAt}, lifting energy to ${next.bpm} BPM.`;
  }
  if (next.energy < prev.energy) {
    return `Cutting at ${cutAt}, bringing it down.`;
  }
  if (widened) {
    return `Blending at ${cutAt}, widening pool to keep momentum.`;
  }
  return `Locking ${next.bpm} BPM at ${cutAt}, holding the groove.`;
}

/** Rule-based track selector scoring energy arc, BPM continuity, and artist/repeat avoidance. */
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
  const lastTrack = history.length > 0 ? history[history.length - 1].track : undefined;
  const targetEnergy = getTargetEnergy(setup.crowd, history.length);

  // Progressive filter pool: strict -> relaxed mood/energy -> relaxed language -> full catalog
  const strict = filterTracks(catalog, setup);
  const relaxedMoodEnergy = filterTracks(catalog, {
    language: setup.language,
    genre: setup.genre,
  });
  const relaxedLanguage = filterTracks(catalog, { genre: setup.genre });

  let widened = false;
  let pool = strict.filter((t) => !playedIds.has(t.id) && !excluded.has(t.id));

  if (pool.length === 0) {
    widened = true;
    pool = relaxedMoodEnergy.filter(
      (t) => !playedIds.has(t.id) && !excluded.has(t.id)
    );
  }
  if (pool.length === 0) {
    pool = relaxedLanguage.filter(
      (t) => !playedIds.has(t.id) && !excluded.has(t.id)
    );
  }
  if (pool.length === 0) {
    pool = catalog.filter((t) => !playedIds.has(t.id) && !excluded.has(t.id));
  }
  // If all tracks have been played in this long session, recycle excluding immediate last & excluded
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

    // Score closeness to target energy curve
    const energyDiff = Math.abs(candidate.energy - targetEnergy);
    score += (5 - energyDiff) * 10;

    // Reward tight BPM flow if coming from a previous track
    if (lastTrack) {
      const bpmDiff = Math.abs(candidate.bpm - lastTrack.bpm);
      score += Math.max(0, 12 - bpmDiff);
    }

    // Small preference for matching setup mood when pool was widened
    if (setup.mood !== "Any" && candidate.mood.includes(setup.mood)) {
      score += 6;
    }

    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return {
    track: best,
    reason: buildReason({
      next: best,
      prev: lastTrack,
      targetEnergy,
      widened,
    }),
  };
}
