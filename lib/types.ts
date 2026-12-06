export type EnergyLevel = 1 | 2 | 3 | 4 | 5;

export type CrowdVibe = "Warm-Up" | "Peak-Time" | "Afterhours";

export type Track = {
  id: string;
  title: string;
  artist: string;
  language: string;
  genre: string;
  mood: string[];
  energy: EnergyLevel;
  bpm: number;
  src: string;
  duration: number;
  inPoint: number;
  outPoint: number;
  peaks: number[];
  license: string;
  placeholder: boolean;
};

export type SetupSelection = {
  language: string;
  genre: string;
  mood: string;
  energy: EnergyLevel | "Any";
  crowd: CrowdVibe;
};

export type DeckId = "A" | "B";

export type PlayHistoryEntry = {
  track: Track;
  status: "played" | "skipped";
  startedAt: number;
};

export type SavedSet = {
  id: string;
  name: string;
  createdAt: string;
  setup: SetupSelection;
  playedCount: number;
  skippedCount: number;
  trackTitles: string[];
};
