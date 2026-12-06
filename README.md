# Mehfil

**Pick the vibe. Let the party run.**

Mehfil is a dual-deck, rule-based auto-DJ web app built with Next.js (App Router), TypeScript, Tailwind CSS, Zustand, and the Web Audio API. Pick an occasion, languages, styles, mood, and crowd energy arc — two synchronized decks crossfade across IN/OUT cues while Mehfil narrates every move.

## Features
- **5-Step Hinglish Setup Wizard**: Occasion → Language (multi-select) → Genre (multi-select) → Mood → Crowd energy curve, with live track counts per card.
- **Dual-Deck Web Audio Engine**: Separate `GainNode` per deck, `linearRampToValueAtTime` crossfading, IN/OUT cue triggers, `Skip`, `Play Full`, and `Pause/Resume`.
- **Rule-Based DJ Agent**: Follows crowd energy curves (`warming-up`, `peak`, `cool-down`), avoids repeats and back-to-back same artist, prefers higher BPM for Garba & Bhangra, and narrates in friendly Hinglish.
- **Canvas Waveform & Shortcuts**: Precomputed peak bars with IN/OUT cue lines and moving playhead; `Space` to pause/resume and `→` to skip.
- **Session Summary & My Sets**: Tracks played vs skipped and saves sets to `localStorage`.

## Audio Catalog & Placeholder Workflow
The initial 30 tracks in `data/tracks.json` and `public/audio/` are self-owned synthesized placeholder stems (`placeholder: true`, `license: "CC0 / self-owned"`), accessed through the `TrackSource` interface in `lib/audio/track-source.ts`. Replace them with your own licensed tracks via `data/tracks.json` or a custom `TrackSource` implementation.

## Scripts
```bash
npm run dev
npm run build
node scripts/verify-core.ts
```
