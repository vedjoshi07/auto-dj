"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { filterTracks, trackSource } from "@/lib/audio/track-source";
import { BRAND } from "@/lib/brand";
import {
  ALL_GENRES,
  ALL_LANGUAGES,
  ALL_MOODS,
  ALL_OCCASIONS,
  CROWD_LABELS,
  GENRE_LABELS,
  LANGUAGE_LABELS,
  MOOD_LABELS,
  OCCASION_LABELS,
} from "@/lib/labels";
import { useDjStore } from "@/lib/store/dj-store";
import type { CrowdMode } from "@/lib/types";

const CROWD_OPTIONS: readonly {
  value: CrowdMode;
  arc: string;
  sub: string;
}[] = [
  {
    value: "warm-up",
    arc: "1 → 3 → 2",
    sub: "Starts easy while people settle in, builds gently.",
  },
  {
    value: "peak",
    arc: "3 → 5 → 4",
    sub: "High-energy dance-floor momentum right away.",
  },
  {
    value: "cool-down",
    arc: "3 → 2 → 1",
    sub: "Eases the room down into mellow late-night cuts.",
  },
];

const STEP_META = [
  {
    title: "Aaj ka scene?",
    subtext: "Pick the occasion so Mehfil tunes the room's vibe.",
  },
  {
    title: "Kaunsi bhasha?",
    subtext: "Pick every language the room wants (multi-select).",
  },
  {
    title: "Kaunsa style bajega?",
    subtext: "Pick as many genres or styles as you want in the mix.",
  },
  {
    title: "Mood kaisa chahiye?",
    subtext: "Choose the emotional flavor for tonight's set.",
  },
  {
    title: "Crowd kaisa hai?",
    subtext: "Set the energy arc across the night.",
  },
] as const;

export function SetupWizard() {
  const router = useRouter();
  const {
    setup,
    wizardStep,
    setOccasion,
    toggleLanguage,
    clearLanguages,
    toggleGenre,
    clearGenres,
    setMood,
    setCrowd,
    setWizardStep,
    resetSession,
  } = useDjStore();

  const allTracks = trackSource.listTracks();
  const currentMeta = STEP_META[wizardStep - 1];

  const countMatches = (override: Partial<typeof setup>) => {
    const scope = {
      occasion: wizardStep >= 1 ? (override.occasion ?? setup.occasion) : "any",
      languages: wizardStep >= 2 ? (override.languages ?? setup.languages) : [],
      genres: wizardStep >= 3 ? (override.genres ?? setup.genres) : [],
      mood: wizardStep >= 4 ? (override.mood ?? setup.mood) : "any",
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
          className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg hover:text-accent"
        >
          {BRAND.wordmark}
        </Link>
        <div className="flex items-center gap-4">
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted tabular-nums">
            {poolCount} {poolCount === 1 ? "track" : "tracks"} ready
          </span>
          <span
            aria-label={`Step ${wizardStep} of 5`}
            className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-accent tabular-nums"
          >
            {wizardStep} / 5
          </span>
        </div>
      </header>

      <div className="space-y-7">
        <div className="space-y-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-raised">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${(wizardStep / 5) * 100}%` }}
            />
          </div>
          <h1 className="pt-4 font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-fg sm:text-6xl">
            {currentMeta.title}
          </h1>
          <p className="text-sm text-muted sm:text-base">{currentMeta.subtext}</p>
        </div>

        {wizardStep === 1 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <OptionCard
              title="Any occasion"
              count={allTracks.length}
              active={setup.occasion === "any"}
              onClick={() => setOccasion("any")}
            />
            {ALL_OCCASIONS.map((occ) => {
              const count = filterTracks(allTracks, { occasion: occ }).length;
              return (
                <OptionCard
                  key={occ}
                  title={OCCASION_LABELS[occ]}
                  count={count}
                  active={setup.occasion === occ}
                  onClick={() => setOccasion(occ)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 2 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <OptionCard
              title="All languages"
              count={countMatches({ languages: [] })}
              active={setup.languages.length === 0}
              onClick={clearLanguages}
            />
            {ALL_LANGUAGES.map((lang) => {
              const count = countMatches({ languages: [lang] });
              return (
                <OptionCard
                  key={lang}
                  title={LANGUAGE_LABELS[lang]}
                  count={count}
                  active={setup.languages.includes(lang)}
                  onClick={() => toggleLanguage(lang)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 3 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <OptionCard
              title="All styles"
              count={countMatches({ genres: [] })}
              active={setup.genres.length === 0}
              onClick={clearGenres}
            />
            {ALL_GENRES.map((genre) => {
              const count = countMatches({ genres: [genre] });
              return (
                <OptionCard
                  key={genre}
                  title={GENRE_LABELS[genre]}
                  count={count}
                  active={setup.genres.includes(genre)}
                  onClick={() => toggleGenre(genre)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 4 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <OptionCard
              title="Any mood"
              count={countMatches({ mood: "any" })}
              active={setup.mood === "any"}
              onClick={() => setMood("any")}
            />
            {ALL_MOODS.map((mood) => {
              const count = countMatches({ mood });
              return (
                <OptionCard
                  key={mood}
                  title={MOOD_LABELS[mood]}
                  count={count}
                  active={setup.mood === mood}
                  onClick={() => setMood(mood)}
                />
              );
            })}
          </div>
        )}

        {wizardStep === 5 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {CROWD_OPTIONS.map((item) => (
              <OptionCard
                key={item.value}
                title={CROWD_LABELS[item.value]}
                subtitle={`${item.arc} · ${item.sub}`}
                count={poolCount > 0 ? poolCount : allTracks.length}
                active={setup.crowd === item.value}
                onClick={() => setCrowd(item.value)}
              />
            ))}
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
          className="cursor-pointer rounded-full bg-accent px-8 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#14080C] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 sm:text-sm"
        >
          {wizardStep < 5 ? "Next →" : "Start the party →"}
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
      className={`flex min-h-[106px] cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-40 sm:p-5 ${
        active
          ? "border-accent bg-accent-soft shadow-[0_0_24px_rgba(255,179,0,0.18)]"
          : "border-border bg-surface hover:border-secondary-text/50 hover:bg-surface-raised"
      }`}
    >
      <div className="space-y-1">
        <span
          className={`font-display text-xl font-bold leading-snug tracking-tight sm:text-2xl ${
            active ? "text-accent" : "text-fg"
          }`}
        >
          {title}
        </span>
        {subtitle ? (
          <p className="text-xs leading-relaxed text-muted">{subtitle}</p>
        ) : null}
      </div>

      <span
        className={`pt-3 font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums ${
          comingSoon ? "text-secondary-text" : "text-muted"
        }`}
      >
        {comingSoon
          ? "coming soon"
          : `${count} ${count === 1 ? "track" : "tracks"} ready`}
      </span>
    </button>
  );
}
