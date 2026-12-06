"use client";

import { create } from "zustand";
import { BRAND } from "@/lib/brand";
import { GENRE_LABELS, OCCASION_LABELS } from "@/lib/labels";
import type {
  CrowdMode,
  Genre,
  Language,
  Mood,
  Occasion,
  PlayHistoryEntry,
  SavedSet,
  SetupSelection,
  Track,
} from "@/lib/types";

const DEFAULT_SETUP: SetupSelection = {
  occasion: "any",
  languages: [],
  genres: [],
  mood: "any",
  crowd: "peak",
};

function readSavedSets(): SavedSet[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BRAND.storageKey);
    return raw ? (JSON.parse(raw) as SavedSet[]) : [];
  } catch {
    return [];
  }
}

function writeSavedSets(sets: SavedSet[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BRAND.storageKey, JSON.stringify(sets));
  } catch {
    // Ignore storage quota errors
  }
}

function toggleItem<T>(list: readonly T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((entry) => entry !== item)
    : [...list, item];
}

type DjStore = {
  setup: SetupSelection;
  wizardStep: number;
  history: PlayHistoryEntry[];
  lastSetDurationSec: number;
  savedSets: SavedSet[];
  setOccasion: (occasion: Occasion | "any") => void;
  toggleLanguage: (language: Language) => void;
  clearLanguages: () => void;
  toggleGenre: (genre: Genre) => void;
  clearGenres: () => void;
  setMood: (mood: Mood | "any") => void;
  setCrowd: (crowd: CrowdMode) => void;
  setWizardStep: (step: number) => void;
  resetSetup: () => void;
  recordTrackOutcome: (track: Track, status: "played" | "skipped") => void;
  setLastSetDurationSec: (seconds: number) => void;
  resetSession: () => void;
  hydrateSavedSets: () => void;
  saveCurrentSet: (name?: string) => SavedSet;
  deleteSavedSet: (id: string) => void;
  loadSetupFromSaved: (setup: SetupSelection) => void;
};

export const useDjStore = create<DjStore>((set, get) => ({
  setup: DEFAULT_SETUP,
  wizardStep: 1,
  history: [],
  lastSetDurationSec: 0,
  savedSets: [],

  setOccasion: (occasion) =>
    set((s) => ({ setup: { ...s.setup, occasion } })),
  toggleLanguage: (language) =>
    set((s) => ({
      setup: { ...s.setup, languages: toggleItem(s.setup.languages, language) },
    })),
  clearLanguages: () =>
    set((s) => ({ setup: { ...s.setup, languages: [] } })),
  toggleGenre: (genre) =>
    set((s) => ({
      setup: { ...s.setup, genres: toggleItem(s.setup.genres, genre) },
    })),
  clearGenres: () =>
    set((s) => ({ setup: { ...s.setup, genres: [] } })),
  setMood: (mood) => set((s) => ({ setup: { ...s.setup, mood } })),
  setCrowd: (crowd) => set((s) => ({ setup: { ...s.setup, crowd } })),

  setWizardStep: (wizardStep) => set({ wizardStep }),
  resetSetup: () => set({ setup: DEFAULT_SETUP, wizardStep: 1 }),

  recordTrackOutcome: (track, status) =>
    set((s) => ({
      history: [...s.history, { track, status, startedAt: Date.now() }],
    })),

  setLastSetDurationSec: (lastSetDurationSec) => set({ lastSetDurationSec }),

  resetSession: () => set({ history: [], lastSetDurationSec: 0 }),

  hydrateSavedSets: () => set({ savedSets: readSavedSets() }),

  saveCurrentSet: (customName) => {
    const { setup, history, savedSets } = get();
    const played = history.filter((h) => h.status === "played");
    const skipped = history.filter((h) => h.status === "skipped");

    const occasionLabel =
      setup.occasion !== "any" ? OCCASION_LABELS[setup.occasion] : "All-Night";
    const genreLabel =
      setup.genres.length > 0
        ? setup.genres.map((g) => GENRE_LABELS[g]).slice(0, 2).join(" + ")
        : "Desi Mix";

    const newSet: SavedSet = {
      id: `set-${Date.now()}`,
      name: customName?.trim() || `${occasionLabel} · ${genreLabel}`,
      createdAt: new Date().toISOString(),
      setup,
      playedCount: played.length,
      skippedCount: skipped.length,
      trackTitles: played.map((h) => h.track.title),
    };
    const next = [newSet, ...savedSets];
    writeSavedSets(next);
    set({ savedSets: next });
    return newSet;
  },

  deleteSavedSet: (id) => {
    const next = get().savedSets.filter((s) => s.id !== id);
    writeSavedSets(next);
    set({ savedSets: next });
  },

  loadSetupFromSaved: (setup) => set({ setup, wizardStep: 5 }),
}));
