export type Language =
  | "hindi"
  | "punjabi"
  | "haryanvi"
  | "bhojpuri"
  | "marathi"
  | "gujarati"
  | "tamil"
  | "telugu"
  | "bengali"
  | "instrumental";

export type Genre =
  | "bollywood-dance"
  | "bhangra"
  | "desi-hip-hop"
  | "retro"
  | "sufi"
  | "garba"
  | "lofi"
  | "classical-fusion"
  | "indie-pop"
  | "devotional";

export type Occasion =
  | "house-party"
  | "sangeet"
  | "garba-night"
  | "road-trip"
  | "college-fest"
  | "diwali"
  | "holi"
  | "chill-evening";

export type Mood =
  | "masti"
  | "romantic"
  | "josh"
  | "nostalgic"
  | "chill"
  | "emotional";

export type EnergyLevel = 1 | 2 | 3 | 4 | 5;

export type CrowdMode = "warm-up" | "peak" | "cool-down";

export type Track = {
  id: string;
  title: string;
  artist: string;
  language: Language;
  genre: Genre;
  occasion: Occasion[];
  mood: Mood[];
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
  occasion: Occasion | "any";
  languages: Language[];
  genres: Genre[];
  mood: Mood | "any";
  crowd: CrowdMode;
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
