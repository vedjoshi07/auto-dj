import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { selectNext } from "../lib/agent/selector.ts";
import {
  clampCueRange,
  computeBeatPulse,
  computeCrossfadeWindow,
  computeDeckPosition,
  computeFrequencyLevels,
  computePeaksFromChannelData,
  computeSimulatedLevels,
  formatTime,
  shouldTriggerCrossfade,
} from "../lib/audio/engine.ts";
import {
  ALL_GENRES,
  ALL_LANGUAGES,
  ALL_MOODS,
  ALL_OCCASIONS,
} from "../lib/labels.ts";
import type { PlayHistoryEntry, SetupSelection, Track } from "../lib/types.ts";

const tracksPath = path.join(process.cwd(), "data", "tracks.json");
const tracks = JSON.parse(fs.readFileSync(tracksPath, "utf8")) as Track[];

// 1. Validate catalog & placeholder audio metadata + >= 3 tracks per language & genre
assert.ok(tracks.length >= 30, `Expected >= 30 tracks, got ${tracks.length}`);
for (const t of tracks) {
  assert.equal(t.placeholder, true, `${t.id} must be marked placeholder: true`);
  assert.ok(t.license.length > 0, `${t.id} missing license`);
  assert.ok(t.duration >= 60 && t.duration <= 90, `${t.id} duration ${t.duration} out of 60-90s`);
  assert.ok(t.inPoint >= 0 && t.inPoint < t.outPoint && t.outPoint <= t.duration, `${t.id} invalid cue points`);
  assert.equal(t.peaks.length, 96, `${t.id} expected 96 precomputed peaks`);
}

for (const lang of ALL_LANGUAGES) {
  const count = tracks.filter((t) => t.language === lang).length;
  assert.ok(count >= 3, `Expected >= 3 tracks for language ${lang}, got ${count}`);
}
for (const genre of ALL_GENRES) {
  const count = tracks.filter((t) => t.genre === genre).length;
  assert.ok(count >= 3, `Expected >= 3 tracks for genre ${genre}, got ${count}`);
}
for (const occ of ALL_OCCASIONS) {
  assert.ok(tracks.some((t) => t.occasion.includes(occ)), `Missing track for occasion: ${occ}`);
}
for (const mood of ALL_MOODS) {
  assert.ok(tracks.some((t) => t.mood.includes(mood)), `Missing track for mood: ${mood}`);
}

// 2. Validate engine pure helpers
assert.deepEqual(clampCueRange(-5, 200, 60), { inPoint: 0, outPoint: 60 });
assert.equal(
  shouldTriggerCrossfade({
    positionSec: 50,
    outPoint: 50,
    duration: 64,
    ignoreOutPoint: false,
    crossfadeSec: 5,
    isCrossfading: false,
  }),
  true
);
assert.equal(
  shouldTriggerCrossfade({
    positionSec: 52,
    outPoint: 50,
    duration: 64,
    ignoreOutPoint: true,
    crossfadeSec: 5,
    isCrossfading: false,
  }),
  false
);
assert.equal(formatTime(69), "1:09");
assert.equal(
  computeDeckPosition({
    contextTime: 18,
    startedAtContextTime: 10,
    startOffsetSec: 6,
    duration: 60,
  }),
  14
);
assert.deepEqual(computeCrossfadeWindow(10, 5), {
  startTime: 10,
  endTime: 15,
  effectiveDuration: 5,
});
assert.equal(
  computePeaksFromChannelData(new Float32Array([0.2, -0.8, 0.4, 0.1]), 2).length,
  2
);

// Analyser levels + CORS silent fallback + beat pulse
const sim = computeSimulatedLevels(120, 0);
assert.ok(sim.bass > 0.5 && sim.overall > 0 && sim.overall <= 1);
const corsFallback = computeFrequencyLevels(new Uint8Array(64), {
  bpm: 128,
  timeSec: 0,
  isPlaying: true,
});
assert.ok(corsFallback.bass > 0.5 && corsFallback.overall > 0);
const activeBins = new Uint8Array(128).fill(200);
const realLevels = computeFrequencyLevels(activeBins);
assert.ok(realLevels.bass > 0.7 && realLevels.mid > 0.7 && realLevels.treble > 0.7);
assert.equal(computeBeatPulse(120, 0), 1);
assert.ok(computeBeatPulse(120, 0.25) < 0.2);

// 3. Validate Mehfil agent selection (Garba/Bhangra higher BPM, no repeats, no same-artist back-to-back)
const setup: SetupSelection = {
  occasion: "sangeet",
  languages: ["punjabi", "gujarati"],
  genres: ["bhangra", "garba"],
  mood: "masti",
  crowd: "peak",
};
const first = selectNext(setup, [], { catalog: tracks });
assert.ok(first.track.genre === "bhangra" || first.track.genre === "garba");
assert.ok(first.track.bpm >= 128, `Expected higher BPM for Garba/Bhangra, got ${first.track.bpm}`);
assert.ok(first.reason.length > 0);

const history: PlayHistoryEntry[] = [
  { track: first.track, status: "played", startedAt: Date.now() },
];
const second = selectNext(setup, history, {
  catalog: tracks,
  excludeIds: ["mehfil-04"],
});
assert.notEqual(second.track.id, first.track.id);
assert.notEqual(second.track.id, "mehfil-04");
assert.notEqual(second.track.artist, first.track.artist);
assert.ok(second.reason.includes(formatTime(first.track.outPoint)));

console.log(`All Mehfil assertions passed (${tracks.length} tracks, >=3 per language/genre).`);
