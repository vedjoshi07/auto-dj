import type {
  CrowdSize,
  EnergyCurve,
  Genre,
  Language,
  Occasion,
} from "./types.ts";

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
  "bollywood-dance": "Bollywood Dance",
  bhangra: "Bhangra",
  "desi-hip-hop": "Desi Hip-Hop",
  retro: "Retro",
  sufi: "Sufi",
  garba: "Garba",
  lofi: "Lo-Fi",
  "classical-fusion": "Classical Fusion",
  "indie-pop": "Indie Pop",
  devotional: "Devotional",
};

export const OCCASION_LABELS: Record<Occasion, string> = {
  "house-party": "House Party",
  sangeet: "Sangeet",
  "garba-night": "Garba Night",
  "road-trip": "Road Trip",
  "college-fest": "College Fest",
  diwali: "Diwali",
  holi: "Holi",
  "chill-evening": "Chill Evening",
};

export const ENERGY_CURVE_LABELS: Record<EnergyCurve, string> = {
  "warming-up": "Warming Up",
  building: "Building",
  peak: "Peak",
  "cooling-down": "Cooling Down",
};

export const CROWD_SIZE_LABELS: Record<CrowdSize, string> = {
  intimate: "Intimate",
  medium: "Medium",
  packed: "Packed",
};
