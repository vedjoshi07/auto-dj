"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { filterTracks, trackSource } from "@/lib/audio/track-source";
import {
  ALL_GENRES,
  ALL_LANGUAGES,
  ALL_OCCASIONS,
  CROWD_SIZE_LABELS,
  ENERGY_CURVE_LABELS,
  GENRE_LABELS,
  LANGUAGE_LABELS,
  OCCASION_LABELS,
} from "@/lib/labels";
import { useDjStore } from "@/lib/store/dj-store";
import type { CrowdSize, EnergyCurve } from "@/lib/types";

const ENERGY_CURVES: readonly {
  value: EnergyCurve;
  sub: string;
}[] = [
  {
    value: "warming-up",
    sub: "Easy openers easing into a steady groove (1 → 3 → 2)",
  },
  {
    value: "building",
    sub: "Gradual climb from warm hooks to peak pressure (2 → 4 → 5)",
  },
  {
    value: "peak",
    sub: "Full dance-floor energy right from track one (4 → 5 → 4)",
  },
  {
    value: "cooling-down",
    sub: "Soft landing for late-night conversations (3 → 2 → 1)",
  },
];

const CROWD_SIZES: readonly {
  value: CrowdSize;
  sub: string;
}[] = [
  {
    value: "intimate",
    sub: "Under 15 people — living-room warmth and tighter transitions",
  },
  {
    value: "medium",
    sub: "15 to 50 people — proper house party flow",
  },
  {
    value: "packed",
    sub: "50+ people — high-BPM energy and big-room peaks",
  },
];

const STEP_META = [
  {
    title: "Pick every language the room wants.",
    hint: "Select one, a few, or leave it open for the whole catalog.",
  },
  {
    title: "Which sounds fit the night?",
    hint: "Mix genres freely — multi-select as many as you want.",
  },
  {
    title: "What's the occasion?",
    hint: "Helps the selector match the mood of the room.",
  },
  {
    title: "How should the energy move?",
    hint: "Choose the arc the auto-DJ follows across the set.",
  },
  {
    title: "How big is the crowd?",
    hint: "Tunes tempo and energy pressure to the room size.",
  },
] as const;

export function SetupWizard() {
  const router = useRouter();
  const {
    setup,
    wizardStep,
    toggleLanguage,
    clearLanguages,
    toggleGenre,
    clearGenres,
    setOccasion,
    setEnergyCurve,
    setCrowdSize,
    setWizardStep,
    resetSession,
  } = useDjStore();

  const allTracks = trackSource.listTracks();
  const currentMeta = STEP_META[wizardStep - 1];

  const countMatches = (
    override: Partial<typeof setup>
  ) => {
    const scope = {
      languages: wizardStep >= 1 ? (override.languages ?? setup.languages) : [],
      genres: wizardStep >= 2 ? (override.genres ?? setup.genres) : [],
      occasion: wizardStep >= 3 ? (override.occasion ?? setup.occasion) : "any",
    };
    return filterTracks(allTracks, scope).length;
  };

  const poolCount = filterTracks(allTracks, setup).length;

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
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between gap-8 px-5 py-6 sm:px-8 sm:py-10">
      <header className="flex items-center justify-between border-b border-border pb-4">
        <Link
          href="/"
          className="font-display text-2xl tracking-[0.08em] text-fg hover:text-accent"
        >
          CUE<span className="text-accent">01</span>
        </Link>
        <div className="flex items-center gap-4">
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted tabular-nums">
            {poolCount} {poolCount === 1 ? "track" : "tracks"} in pool
          </span>
          <span
            aria-label={`Step ${wizardStep} of 5`}
            className="font-mono text-xs uppercase tracking-[0.18em] text-accent tabular-nums"
          >
            {wizardStep} / 5
          </span>
        </div>
      </header>

      <div className="space-y-7">
        <div className="space-y-2">
          <div className="h-1 w-full overflow-hidden rounded-full bg-surface-raised">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${(wizardStep / 5) * 100}%` }}
            />
          </div>
          <h1 className="pt-4 font-display text-4xl leading-[0.95] tracking-[0.03em] text-fg sm:text-6xl">
            {currentMeta.title}
          </h1>
          <p className="text-sm text-muted sm:text-base">{currentMeta.hint}</p>
        </div>

        {wizardStep === 1 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <OptionCard
              title="All Languages"
              count={allTracks.length}
              active={setup.languages.length === 0}
              onClick={clearLanguages}
            />
            {ALL_LANGUAGES.map((lang) => {
              const count = filterTracks(allTracks, { languages: [lang] }).length;
              const active = setup.languages.includes(lang);
              return (
                <OptionCard
                  key={lang}
                  title={LANGUAGE_LABELS[lang]}
                  count={count}
                  active={active}
                  onClick={() => toggleLanguage(lang)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 2 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <OptionCard
              title="All Genres"
              count={countMatches({ genres: [] })}
              active={setup.genres.length === 0}
              onClick={clearGenres}
            />
            {ALL_GENRES.map((genre) => {
              const count = countMatches({ genres: [genre] });
              const active = setup.genres.includes(genre);
              return (
                <OptionCard
                  key={genre}
                  title={GENRE_LABELS[genre]}
                  count={count}
                  active={active}
                  onClick={() => toggleGenre(genre)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 3 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <OptionCard
              title="Any Occasion"
              count={countMatches({ occasion: "any" })}
              active={setup.occasion === "any"}
              onClick={() => setOccasion("any")}
            />
            {ALL_OCCASIONS.map((occ) => {
              const count = countMatches({ occasion: occ });
              const active = setup.occasion === occ;
              return (
                <OptionCard
                  key={occ}
                  title={OCCASION_LABELS[occ]}
                  count={count}
                  active={active}
                  onClick={() => setOccasion(occ)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 4 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ENERGY_CURVES.map((item) => {
              const active = setup.energyCurve === item.value;
              return (
                <OptionCard
                  key={item.value}
                  title={ENERGY_CURVE_LABELS[item.value]}
                  subtitle={item.sub}
                  count={poolCount > 0 ? poolCount : allTracks.length}
                  active={active}
                  onClick={() => setEnergyCurve(item.value)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 5 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {CROWD_SIZES.map((item) => {
              const active = setup.crowdSize === item.value;
              return (
                <OptionCard
                  key={item.value}
                  title={CROWD_SIZE_LABELS[item.value]}
                  subtitle={item.sub}
                  count={poolCount > 0 ? poolCount : allTracks.length}
                  active={active}
                  onClick={() => setCrowdSize(item.value)}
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
          {wizardStep < 5 ? "Next →" : "Start Mixing →"}
        </button>
      </footer>
    </div>
  );
}

type OptionCardProps = {
  title: string;
  subtitle?: string;
  count: number;
  active: boolean;
  onClick: () => void;
};

function OptionCard({
  title,
  subtitle,
  count,
  active,
  onClick,
}: OptionCardProps) {
  const comingSoon = count === 0;

  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={comingSoon}
      onClick={onClick}
      className={`flex min-h-[104px] cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-40 sm:p-5 ${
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

      <span className="pt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-muted tabular-nums">
        {comingSoon
          ? "coming soon"
          : `${count} ${count === 1 ? "track" : "tracks"} ready`}
      </span>
    </button>
  );
}
