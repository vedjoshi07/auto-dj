"use client";

import { create } from "zustand";
import { GENRE_LABELS, OCCASION_LABELS } from "@/lib/labels";
import type {
  CrowdSize,
  EnergyCurve,
  Genre,
  Language,
  Occasion,
  PlayHistoryEntry,
  SavedSet,
  SetupSelection,
  Track,
} from "@/lib/types";

const SAVED_SETS_KEY = "cue01.saved-sets.v2";

const DEFAULT_SETUP: SetupSelection = {
  languages: [],
  genres: [],
  occasion: "any",
  energyCurve: "building",
  crowdSize: "medium",
};

function readSavedSets(): SavedSet[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_SETS_KEY);
    return raw ? (JSON.parse(raw) as SavedSet[]) : [];
  } catch {
    return [];
  }
}

function writeSavedSets(sets: SavedSet[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SAVED_SETS_KEY, JSON.stringify(sets));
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
  savedSets: SavedSet[];
  toggleLanguage: (language: Language) => void;
  clearLanguages: () => void;
  toggleGenre: (genre: Genre) => void;
  clearGenres: () => void;
  setOccasion: (occasion: Occasion | "any") => void;
  setEnergyCurve: (energyCurve: EnergyCurve) => void;
  setCrowdSize: (crowdSize: CrowdSize) => void;
  setWizardStep: (step: number) => void;
  resetSetup: () => void;
  recordTrackOutcome: (track: Track, status: "played" | "skipped") => void;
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
  savedSets: [],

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

  setOccasion: (occasion) =>
    set((s) => ({ setup: { ...s.setup, occasion } })),
  setEnergyCurve: (energyCurve) =>
    set((s) => ({ setup: { ...s.setup, energyCurve } })),
  setCrowdSize: (crowdSize) =>
    set((s) => ({ setup: { ...s.setup, crowdSize } })),

  setWizardStep: (wizardStep) => set({ wizardStep }),
  resetSetup: () => set({ setup: DEFAULT_SETUP, wizardStep: 1 }),

  recordTrackOutcome: (track, status) =>
    set((s) => ({
      history: [...s.history, { track, status, startedAt: Date.now() }],
    })),

  resetSession: () => set({ history: [] }),

  hydrateSavedSets: () => set({ savedSets: readSavedSets() }),

  saveCurrentSet: (customName) => {
    const { setup, history, savedSets } = get();
    const played = history.filter((h) => h.status === "played");
    const skipped = history.filter((h) => h.status === "skipped");

    const genreLabel =
      setup.genres.length > 0
        ? setup.genres.map((g) => GENRE_LABELS[g]).slice(0, 2).join(" + ")
        : "All Genres";
    const occasionLabel =
      setup.occasion !== "any" ? OCCASION_LABELS[setup.occasion] : "Any Vibe";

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
