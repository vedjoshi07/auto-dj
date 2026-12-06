"use client";

import { create } from "zustand";
import type {
  CrowdVibe,
  EnergyLevel,
  PlayHistoryEntry,
  SavedSet,
  SetupSelection,
  Track,
} from "@/lib/types";

const SAVED_SETS_KEY = "cue01.saved-sets.v1";

const DEFAULT_SETUP: SetupSelection = {
  language: "Any",
  genre: "Any",
  mood: "Any",
  energy: "Any",
  crowd: "Peak-Time",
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

type DjStore = {
  setup: SetupSelection;
  wizardStep: number;
  history: PlayHistoryEntry[];
  savedSets: SavedSet[];
  setLanguage: (language: string) => void;
  setGenre: (genre: string) => void;
  setMood: (mood: string) => void;
  setEnergy: (energy: EnergyLevel | "Any") => void;
  setCrowd: (crowd: CrowdVibe) => void;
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

  setLanguage: (language) =>
    set((s) => ({ setup: { ...s.setup, language } })),
  setGenre: (genre) => set((s) => ({ setup: { ...s.setup, genre } })),
  setMood: (mood) => set((s) => ({ setup: { ...s.setup, mood } })),
  setEnergy: (energy) => set((s) => ({ setup: { ...s.setup, energy } })),
  setCrowd: (crowd) => set((s) => ({ setup: { ...s.setup, crowd } })),
  setWizardStep: (wizardStep) => set({ wizardStep }),
  resetSetup: () => set({ setup: DEFAULT_SETUP, wizardStep: 1 }),

  recordTrackOutcome: (track, status) =>
    set((s) => ({
      history: [
        ...s.history,
        { track, status, startedAt: Date.now() },
      ],
    })),

  resetSession: () => set({ history: [] }),

  hydrateSavedSets: () => set({ savedSets: readSavedSets() }),

  saveCurrentSet: (customName) => {
    const { setup, history, savedSets } = get();
    const played = history.filter((h) => h.status === "played");
    const skipped = history.filter((h) => h.status === "skipped");
    const labelParts = [
      setup.genre !== "Any" ? setup.genre : "Open Format",
      setup.crowd,
    ];
    const newSet: SavedSet = {
      id: `set-${Date.now()}`,
      name: customName?.trim() || labelParts.join(" · "),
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
