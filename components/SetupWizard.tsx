"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { filterTracks, trackSource } from "@/lib/audio/track-source";
import { useDjStore } from "@/lib/store/dj-store";
import type { CrowdVibe, EnergyLevel } from "@/lib/types";

const LANGUAGES = ["Any", "Instrumental", "English", "Spanish", "Japanese"] as const;
const GENRES = ["Any", "House", "Techno", "Breaks", "Ambient", "Electro"] as const;
const MOODS = ["Any", "Warm", "Euphoric", "Driving", "Dark", "Hypnotic", "Chill"] as const;
const ENERGIES: readonly { value: EnergyLevel | "Any"; label: string; sub: string }[] = [
  { value: "Any", label: "Any Energy", sub: "Full dynamic arc" },
  { value: 1, label: "Level 1", sub: "Floating / Sub-ambient" },
  { value: 2, label: "Level 2", sub: "Deep / Late groove" },
  { value: 3, label: "Level 3", sub: "Locked / Mid-tempo" },
  { value: 4, label: "Level 4", sub: "Heavy / Club pressure" },
  { value: 5, label: "Level 5", sub: "Peak / Maximum drive" },
];
const CROWDS: readonly { value: CrowdVibe; label: string; sub: string }[] = [
  {
    value: "Warm-Up",
    label: "Warm-Up",
    sub: "Gradual rise from low energy into steady groove (1 → 3 → 2)",
  },
  {
    value: "Peak-Time",
    label: "Peak-Time",
    sub: "Builds tension toward sustained high-energy cuts (2 → 5 → 4)",
  },
  {
    value: "Afterhours",
    label: "Afterhours",
    sub: "Hypnotic late-night descent with deep rollers (3 → 4 → 1)",
  },
];

const STEP_META = [
  { title: "Choose Language", hint: "Filter vocals or keep it purely instrumental." },
  { title: "Select Genre", hint: "Pick the rhythmic backbone for your set." },
  { title: "Dial In Mood", hint: "Narrow the emotional color of the room." },
  { title: "Target Energy", hint: "Lock a fixed intensity or let the agent arc." },
  { title: "Read the Crowd", hint: "Choose the energy curve the selector follows." },
] as const;

export function SetupWizard() {
  const router = useRouter();
  const {
    setup,
    wizardStep,
    setLanguage,
    setGenre,
    setMood,
    setEnergy,
    setCrowd,
    setWizardStep,
    resetSession,
  } = useDjStore();

  const allTracks = trackSource.listTracks();
  const currentMeta = STEP_META[wizardStep - 1];

  const countFor = (
    override: Partial<{
      language: string;
      genre: string;
      mood: string;
      energy: EnergyLevel | "Any";
    }>
  ) => {
    const scope = {
      language: wizardStep >= 1 ? override.language ?? setup.language : "Any",
      genre: wizardStep >= 2 ? override.genre ?? setup.genre : "Any",
      mood: wizardStep >= 3 ? override.mood ?? setup.mood : "Any",
      energy: wizardStep >= 4 ? override.energy ?? setup.energy : "Any",
    };
    return filterTracks(allTracks, scope).length;
  };

  const totalMatching = filterTracks(allTracks, setup).length;

  const handleNext = () => {
    if (wizardStep < 5) {
      setWizardStep(wizardStep + 1);
      return;
    }
    resetSession();
    router.push("/player");
  };

  const handleBack = () => {
    if (wizardStep > 1) {
      setWizardStep(wizardStep - 1);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-between gap-8 px-5 py-6 sm:px-8 sm:py-10">
      <header className="flex items-center justify-between border-b border-border pb-4">
        <Link
          href="/"
          className="font-display text-2xl tracking-[0.08em] text-fg hover:text-accent"
        >
          CUE<span className="text-accent">01</span>
        </Link>
        <div className="flex items-center gap-4">
          <span
            aria-label={`Step ${wizardStep} of 5`}
            className="font-mono text-xs uppercase tracking-[0.18em] text-accent tabular-nums"
          >
            {wizardStep} / 5
          </span>
        </div>
      </header>

      <div className="space-y-8">
        <div className="space-y-2">
          <div className="h-1 w-full overflow-hidden rounded-full bg-surface-raised">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${(wizardStep / 5) * 100}%` }}
            />
          </div>
          <h1 className="pt-4 font-display text-4xl tracking-[0.03em] text-fg sm:text-6xl">
            {currentMeta.title}
          </h1>
          <p className="text-sm text-muted sm:text-base">{currentMeta.hint}</p>
        </div>

        {wizardStep === 1 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {LANGUAGES.map((lang) => {
              const count = countFor({ language: lang });
              const active = setup.language === lang;
              return (
                <OptionCard
                  key={lang}
                  title={lang === "Any" ? "Any Language" : lang}
                  count={count}
                  active={active}
                  disabled={count === 0}
                  onClick={() => setLanguage(lang)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 2 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {GENRES.map((genre) => {
              const count = countFor({ genre });
              const active = setup.genre === genre;
              return (
                <OptionCard
                  key={genre}
                  title={genre === "Any" ? "All Genres" : genre}
                  count={count}
                  active={active}
                  disabled={count === 0}
                  onClick={() => setGenre(genre)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 3 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MOODS.map((mood) => {
              const count = countFor({ mood });
              const active = setup.mood === mood;
              return (
                <OptionCard
                  key={mood}
                  title={mood === "Any" ? "Any Mood" : mood}
                  count={count}
                  active={active}
                  disabled={count === 0}
                  onClick={() => setMood(mood)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 4 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ENERGIES.map((item) => {
              const count = countFor({ energy: item.value });
              const active = setup.energy === item.value;
              return (
                <OptionCard
                  key={String(item.value)}
                  title={item.label}
                  subtitle={item.sub}
                  count={count}
                  active={active}
                  disabled={count === 0}
                  onClick={() => setEnergy(item.value)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 5 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {CROWDS.map((item) => {
              const active = setup.crowd === item.value;
              return (
                <OptionCard
                  key={item.value}
                  title={item.label}
                  subtitle={item.sub}
                  count={totalMatching > 0 ? totalMatching : allTracks.length}
                  countLabel={totalMatching > 0 ? "in pool" : "fallback pool"}
                  active={active}
                  disabled={false}
                  onClick={() => setCrowd(item.value)}
                />
              );
            })}
          </div>
        )}
      </div>

      <footer className="flex items-center justify-between border-t border-border pt-5">
        <button
          type="button"
          onClick={handleBack}
          disabled={wizardStep === 1}
          className="cursor-pointer rounded-full border border-border px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted transition-colors hover:border-fg/40 hover:text-fg disabled:cursor-not-allowed disabled:opacity-35"
        >
          Back
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="cursor-pointer rounded-full bg-accent px-8 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#07080B] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 sm:text-sm"
        >
          {wizardStep < 5 ? "Next →" : "Launch Decks →"}
        </button>
      </footer>
    </div>
  );
}

type OptionCardProps = {
  title: string;
  subtitle?: string;
  count: number;
  countLabel?: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
};

function OptionCard({
  title,
  subtitle,
  count,
  countLabel,
  active,
  disabled,
  onClick,
}: OptionCardProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-[108px] cursor-pointer flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? "border-accent bg-accent-soft shadow-[0_0_24px_rgba(0,240,255,0.16)]"
          : "border-border bg-surface hover:border-fg/35 hover:bg-surface-raised"
      }`}
    >
      <div className="space-y-1">
        <span
          className={`font-display text-2xl tracking-[0.04em] ${
            active ? "text-accent" : "text-fg"
          }`}
        >
          {title}
        </span>
        {subtitle ? (
          <p className="text-xs leading-relaxed text-muted">{subtitle}</p>
        ) : null}
      </div>

      <span className="pt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted tabular-nums">
        {count} {countLabel ?? (count === 1 ? "track" : "tracks")}
      </span>
    </button>
  );
}
