import type {
  CrowdMode,
  Genre,
  Language,
  Mood,
  Occasion,
} from "./types.ts";

export const ALL_OCCASIONS: readonly Occasion[] = [
  "house-party",
  "sangeet",
  "garba-night",
  "road-trip",
  "college-fest",
  "diwali",
  "holi",
  "chill-evening",
];

export const ALL_LANGUAGES: readonly Language[] = [
  "hindi",
  "punjabi",
  "haryanvi",
  "bhojpuri",
  "marathi",
  "gujarati",
  "tamil",
  "telugu",
  "bengali",
  "instrumental",
];

export const ALL_GENRES: readonly Genre[] = [
  "bollywood-dance",
  "bhangra",
  "desi-hip-hop",
  "retro",
  "sufi",
  "garba",
  "lofi",
  "classical-fusion",
  "indie-pop",
  "devotional",
];

export const ALL_MOODS: readonly Mood[] = [
  "masti",
  "romantic",
  "josh",
  "nostalgic",
  "chill",
  "emotional",
];

export const OCCASION_LABELS: Record<Occasion, string> = {
  "house-party": "House party",
  sangeet: "Sangeet / Shaadi",
  "garba-night": "Garba night",
  "road-trip": "Road trip",
  "college-fest": "College fest",
  diwali: "Diwali party",
  holi: "Holi",
  "chill-evening": "Chill evening",
};

export const LANGUAGE_LABELS: Record<Language, string> = {
  hindi: "Hindi",
  punjabi: "Punjabi",
  haryanvi: "Haryanvi",
  bhojpuri: "Bhojpuri",
  marathi: "Marathi",
  gujarati: "Gujarati",
  tamil: "Tamil",
  telugu: "Telugu",
  bengali: "Bengali",
  instrumental: "Instrumental",
};

export const GENRE_LABELS: Record<Genre, string> = {
  "bollywood-dance": "Bollywood dance",
  bhangra: "Bhangra",
  "desi-hip-hop": "Desi hip-hop",
  retro: "Retro filmi",
  sufi: "Sufi",
  garba: "Garba",
  lofi: "Lo-fi chill",
  "classical-fusion": "Classical fusion",
  "indie-pop": "Indie pop",
  devotional: "Devotional",
};

export const MOOD_LABELS: Record<Mood, string> = {
  masti: "Masti",
  romantic: "Romantic",
  josh: "Josh",
  nostalgic: "Nostalgic",
  chill: "Chill",
  emotional: "Emotional",
};

export const CROWD_LABELS: Record<CrowdMode, string> = {
  "warm-up": "Warm-up (dheere dheere)",
  peak: "Peak (full josh)",
  "cool-down": "Cool-down (aaram se)",
};

export const OCCASION_ICONS: Record<Occasion, string> = {
  "house-party": "🏠",
  sangeet: "💃",
  "garba-night": "🪔",
  "road-trip": "🚗",
  "college-fest": "🎓",
  diwali: "✨",
  holi: "🎨",
  "chill-evening": "🌙",
};

export const GENRE_ICONS: Record<Genre, string> = {
  "bollywood-dance": "🪩",
  bhangra: "🥁",
  "desi-hip-hop": "🎤",
  retro: "📻",
  sufi: "🕯️",
  garba: "🪘",
  lofi: "☕",
  "classical-fusion": "🎶",
  "indie-pop": "🎸",
  devotional: "🪷",
};

export const MOOD_ICONS: Record<Mood, string> = {
  masti: "🎉",
  romantic: "💛",
  josh: "⚡",
  nostalgic: "🎞️",
  chill: "🍃",
  emotional: "💫",
};
