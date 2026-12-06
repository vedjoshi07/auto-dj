"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BRAND } from "@/lib/brand";
import {
  CROWD_LABELS,
  GENRE_LABELS,
  MOOD_LABELS,
  OCCASION_LABELS,
} from "@/lib/labels";
import { useDjStore } from "@/lib/store/dj-store";

export default function SummaryPage() {
  const router = useRouter();
  const setup = useDjStore((s) => s.setup);
  const history = useDjStore((s) => s.history);
  const hydrateSavedSets = useDjStore((s) => s.hydrateSavedSets);
  const saveCurrentSet = useDjStore((s) => s.saveCurrentSet);
  const resetSession = useDjStore((s) => s.resetSession);

  const [setName, setSetName] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    hydrateSavedSets();
  }, [hydrateSavedSets]);

  const played = history.filter((h) => h.status === "played");
  const skipped = history.filter((h) => h.status === "skipped");

  const vibeSummary = [
    setup.occasion !== "any" ? OCCASION_LABELS[setup.occasion] : "All scenes",
    setup.genres.length > 0
      ? setup.genres.map((g) => GENRE_LABELS[g]).join(", ")
      : "All styles",
    setup.mood !== "any" ? MOOD_LABELS[setup.mood] : "Any mood",
    CROWD_LABELS[setup.crowd],
  ].join(" · ");

  const handleSaveYes = () => {
    saveCurrentSet(setName);
    setSaved(true);
  };

  const handleDiscardNo = () => {
    resetSession();
    router.push("/");
  };

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-4xl flex-col justify-between gap-10 px-5 py-6 sm:px-8 sm:py-10">
      <header className="flex items-center justify-between border-b border-border pb-4">
        <Link
          href="/"
          className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg hover:text-accent"
        >
          {BRAND.wordmark}
        </Link>
        <Link
          href="/sets"
          className="font-mono text-xs uppercase tracking-[0.18em] text-muted hover:text-accent"
        >
          My Sets
        </Link>
      </header>

      <main className="space-y-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-secondary-text">
            That was the set
          </p>
          <h1 className="font-display text-5xl font-extrabold tracking-tight text-fg sm:text-7xl">
            Party ka set
          </h1>
          <p className="text-sm text-muted sm:text-base">{vibeSummary}</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
              Played
            </span>
            <p className="mt-2 font-display text-5xl font-extrabold text-accent tabular-nums">
              {played.length}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
              Skipped
            </span>
            <p className="mt-2 font-display text-5xl font-extrabold text-fg tabular-nums">
              {skipped.length}
            </p>
          </div>
        </div>

        {history.length > 0 ? (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface px-5">
            {history.map((entry, idx) => (
              <li
                key={`${entry.track.id}-${idx}`}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-fg">
                    {entry.track.title}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {entry.track.artist} · {entry.track.bpm} BPM ·{" "}
                    {entry.track.license}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] ${
                    entry.status === "played"
                      ? "bg-accent-soft text-accent"
                      : "border border-border text-muted"
                  }`}
                >
                  {entry.status}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
            Abhi tak koi track log nahi hua.
          </p>
        )}

        <section
          aria-label="Save this set"
          className="space-y-4 rounded-2xl border border-accent-border bg-surface p-6"
        >
          {!saved ? (
            <>
              <h2 className="font-display text-3xl font-bold tracking-tight text-fg">
                Save this set?
              </h2>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={setName}
                  onChange={(e) => setSetName(e.target.value)}
                  placeholder="Naam do (e.g. Diwali Terrace Jam)"
                  aria-label="Set name"
                  className="flex-1 rounded-full border border-border bg-[#14080C] px-4 py-2.5 text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none"
                />
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleSaveYes}
                    className="cursor-pointer rounded-full bg-accent px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#14080C]"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={handleDiscardNo}
                    className="cursor-pointer rounded-full border border-border px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted hover:text-fg"
                  >
                    No
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                Set saved in My Sets.
              </p>
              <div className="flex gap-3">
                <Link
                  href="/sets"
                  className="rounded-full bg-accent px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#14080C]"
                >
                  Open My Sets →
                </Link>
                <Link
                  href="/setup"
                  className="rounded-full border border-border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-fg hover:border-accent"
                >
                  New Party
                </Link>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-border pt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        {`${BRAND.wordmark} // Party Log`}
      </footer>
    </div>
  );
}
