import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { selectNext } from "../lib/agent/selector.ts";
import {
  clampCueRange,
  computeCrossfadeWindow,
  computeDeckPosition,
  computePeaksFromChannelData,
  formatTime,
  shouldTriggerCrossfade,
} from "../lib/audio/engine.ts";
import {
  ALL_GENRES,
  ALL_LANGUAGES,
  ALL_OCCASIONS,
} from "../lib/labels.ts";
import type { PlayHistoryEntry, SetupSelection, Track } from "../lib/types.ts";

const tracksPath = path.join(process.cwd(), "data", "tracks.json");
const tracks = JSON.parse(fs.readFileSync(tracksPath, "utf8")) as Track[];

// 1. Validate catalog & placeholder audio metadata + full Indian option coverage
assert.ok(tracks.length >= 20, `Expected >= 20 tracks, got ${tracks.length}`);
for (const t of tracks) {
  assert.equal(t.placeholder, true, `${t.id} must be marked placeholder: true`);
  assert.ok(t.license.length > 0, `${t.id} missing license`);
  assert.ok(t.duration >= 60 && t.duration <= 90, `${t.id} duration ${t.duration} out of 60-90s`);
  assert.ok(t.inPoint >= 0 && t.inPoint < t.outPoint && t.outPoint <= t.duration, `${t.id} invalid cue points`);
  assert.equal(t.peaks.length, 96, `${t.id} expected 96 precomputed peaks`);
}

for (const lang of ALL_LANGUAGES) {
  assert.ok(tracks.some((t) => t.language === lang), `Missing track for language: ${lang}`);
}
for (const genre of ALL_GENRES) {
  assert.ok(tracks.some((t) => t.genre === genre), `Missing track for genre: ${genre}`);
}
for (const occ of ALL_OCCASIONS) {
  assert.ok(tracks.some((t) => t.occasion.includes(occ)), `Missing track for occasion: ${occ}`);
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

// 3. Validate localized agent selection (multi-select + Garba/Bhangra higher BPM + no back-to-back artist)
const setup: SetupSelection = {
  languages: ["punjabi", "gujarati"],
  genres: ["bhangra", "garba"],
  occasion: "sangeet",
  energyCurve: "peak",
  crowdSize: "packed",
};
const first = selectNext(setup, [], { catalog: tracks });
assert.ok(first.track.genre === "bhangra" || first.track.genre === "garba");
assert.ok(first.track.bpm >= 136, `Expected high BPM preference for Garba/Bhangra, got ${first.track.bpm}`);
assert.ok(first.reason.length > 0);

const history: PlayHistoryEntry[] = [
  { track: first.track, status: "played", startedAt: Date.now() },
];
const second = selectNext(setup, history, {
  catalog: tracks,
  excludeIds: ["cue-05"],
});
assert.notEqual(second.track.id, first.track.id);
assert.notEqual(second.track.id, "cue-05");
assert.notEqual(second.track.artist, first.track.artist);
assert.ok(second.reason.includes(formatTime(first.track.outPoint)));

console.log(`All localized assertions passed (${tracks.length} tracks, 10 languages, 10 genres, 8 occasions).`);
