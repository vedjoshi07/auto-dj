"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BRAND } from "@/lib/brand";
import {
  CROWD_LABELS,
  GENRE_LABELS,
  OCCASION_LABELS,
} from "@/lib/labels";
import { useDjStore } from "@/lib/store/dj-store";

export default function SetsPage() {
  const router = useRouter();
  const savedSets = useDjStore((s) => s.savedSets);
  const hydrateSavedSets = useDjStore((s) => s.hydrateSavedSets);
  const deleteSavedSet = useDjStore((s) => s.deleteSavedSet);
  const loadSetupFromSaved = useDjStore((s) => s.loadSetupFromSaved);
  const resetSession = useDjStore((s) => s.resetSession);

  useEffect(() => {
    hydrateSavedSets();
  }, [hydrateSavedSets]);

  const handleReplay = (id: string) => {
    const found = savedSets.find((s) => s.id === id);
    if (!found) return;
    loadSetupFromSaved(found.setup);
    resetSession();
    router.push("/player");
  };

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-5xl flex-col justify-between gap-10 px-5 py-6 sm:px-8 sm:py-10">
      <header className="flex items-center justify-between border-b border-border pb-4">
        <Link
          href="/"
          className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg hover:text-accent"
        >
          {BRAND.wordmark}
        </Link>
        <Link
          href="/setup"
          className="rounded-full bg-accent px-5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#14080C]"
        >
          New Party
        </Link>
      </header>

      <main className="flex-1 space-y-8">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-secondary-text">
            Saved Vibes
          </p>
          <h1 className="font-display text-5xl font-extrabold tracking-tight text-fg sm:text-7xl">
            My Sets
          </h1>
          <p className="text-sm text-muted sm:text-base">
            Purani mehfilein — saved locally in your browser.
          </p>
        </div>

        {savedSets.length === 0 ? (
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-base text-muted">Abhi koi saved set nahi hai.</p>
            <Link
              href="/setup"
              className="inline-block rounded-full border border-accent-border bg-accent-soft px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-accent"
            >
              Start the party →
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {savedSets.map((item) => {
              const genreText =
                item.setup.genres.length > 0
                  ? item.setup.genres.map((g) => GENRE_LABELS[g]).join(", ")
                  : "All styles";
              const occasionText =
                item.setup.occasion !== "any"
                  ? OCCASION_LABELS[item.setup.occasion]
                  : "All scenes";

              return (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <h2 className="font-display text-3xl font-bold tracking-tight text-fg">
                      {item.name}
                    </h2>
                    <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
                      {occasionText} · {genreText} ·{" "}
                      {CROWD_LABELS[item.setup.crowd]} · {item.playedCount}{" "}
                      played / {item.skippedCount} skipped
                    </p>
                    {item.trackTitles.length > 0 ? (
                      <p className="text-xs text-muted">
                        {item.trackTitles.slice(0, 5).join(" → ")}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleReplay(item.id)}
                      className="cursor-pointer rounded-full bg-accent px-5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#14080C]"
                    >
                      Run Vibe
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedSet(item.id)}
                      aria-label={`Delete saved set ${item.name}`}
                      className="cursor-pointer rounded-full border border-border px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted hover:border-secondary-text/60 hover:text-secondary-text"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <footer className="border-t border-border pt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        {`${BRAND.wordmark} // Saved in localStorage`}
      </footer>
    </div>
  );
}
