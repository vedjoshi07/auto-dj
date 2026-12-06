import { formatTime } from "../audio/engine.ts";
import { filterTracks, trackSource } from "../audio/track-source.ts";
import { GENRE_LABELS } from "../labels.ts";
import type {
  CrowdSize,
  EnergyCurve,
  PlayHistoryEntry,
  SetupSelection,
  Track,
} from "../types.ts";

export type AgentSelection = {
  track: Track;
  reason: string;
};

const ENERGY_CURVES: Record<EnergyCurve, readonly number[]> = {
  "warming-up": [1, 2, 2, 3, 3, 2, 2, 1],
  building: [2, 2, 3, 3, 4, 4, 5, 4],
  peak: [4, 5, 5, 4, 5, 5, 4, 4],
  "cooling-down": [3, 3, 2, 2, 1, 1, 2, 1],
};

export function getTargetEnergy(
  curve: EnergyCurve,
  crowdSize: CrowdSize,
  stepIndex: number
): number {
  const base = ENERGY_CURVES[curve][stepIndex % ENERGY_CURVES[curve].length];
  if (crowdSize === "packed") return Math.min(5, base + 1);
  if (crowdSize === "intimate") return Math.max(1, base - 1);
  return base;
}

function buildReason(params: {
  next: Track;
  prev: Track | undefined;
  widened: boolean;
}): string {
  const { next, prev, widened } = params;
  const genreName = GENRE_LABELS[next.genre];

  if (!prev) {
    return `Opening the room with ${genreName} at ${next.bpm} BPM.`;
  }

  const cutAt = formatTime(prev.outPoint);
  if (next.genre === "garba" || next.genre === "bhangra") {
    return `Cutting at ${cutAt} — pushing the ${genreName.toLowerCase()} tempo to ${next.bpm} BPM.`;
  }
  if (next.energy > prev.energy) {
    return `Cutting at ${cutAt} — lifting the vibe with ${next.bpm} BPM ${genreName}.`;
  }
  if (next.energy < prev.energy) {
    return `Cutting at ${cutAt} — bringing the room down smoothly.`;
  }
  if (widened) {
    return `Blending at ${cutAt} — opening the crate to keep the flow alive.`;
  }
  return `Mixing in at ${cutAt} — locking ${next.bpm} BPM on the floor.`;
}

/** Rule-based track selector matching Indian languages, genres, energy curves, and Garba/Bhangra tempo bias. */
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
  const targetEnergy = getTargetEnergy(
    setup.energyCurve,
    setup.crowdSize,
    history.length
  );

  // Progressive pool: strict -> drop occasion -> drop genres -> full catalog
  const strict = filterTracks(catalog, setup);
  const relaxedOccasion = filterTracks(catalog, {
    languages: setup.languages,
    genres: setup.genres,
  });
  const relaxedGenre = filterTracks(catalog, {
    languages: setup.languages,
  });

  let widened = false;
  let pool = strict.filter((t) => !playedIds.has(t.id) && !excluded.has(t.id));

  if (pool.length === 0) {
    widened = true;
    pool = relaxedOccasion.filter(
      (t) => !playedIds.has(t.id) && !excluded.has(t.id)
    );
  }
  if (pool.length === 0) {
    pool = relaxedGenre.filter(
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

    // Score closeness to target energy curve
    const energyDiff = Math.abs(candidate.energy - targetEnergy);
    score += (5 - energyDiff) * 10;

    // Prefer higher BPM for Garba and Bhangra sets
    if (candidate.genre === "garba" || candidate.genre === "bhangra") {
      score += Math.max(0, (candidate.bpm - 115) * 0.65);
    }

    // Reward smooth BPM transition when not shifting into fast folk/bhangra
    if (lastTrack) {
      const bpmDiff = Math.abs(candidate.bpm - lastTrack.bpm);
      score += Math.max(0, 10 - bpmDiff * 0.5);
    }

    if (
      setup.occasion !== "any" &&
      candidate.occasion.includes(setup.occasion)
    ) {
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
      widened,
    }),
  };
}
