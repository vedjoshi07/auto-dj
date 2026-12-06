import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex min-h-[100svh] flex-col justify-between px-5 py-6 sm:px-10 sm:py-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between border-b border-border pb-4">
        <span className="font-display text-2xl tracking-[0.08em] text-fg">
          CUE<span className="text-accent">01</span>
        </span>
        <Link
          href="/sets"
          className="font-mono text-xs uppercase tracking-[0.18em] text-muted transition-colors hover:text-accent"
        >
          My Sets
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center py-12">
        <div className="max-w-3xl space-y-6">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
            Dual-Deck Auto-DJ · Built for the Room
          </p>

          <h1 className="font-display text-[clamp(4.5rem,16vw,10.5rem)] leading-[0.88] tracking-[0.02em] text-fg">
            CUE<span className="text-accent">01</span>
          </h1>

          <p className="text-xl font-medium tracking-tight text-fg sm:text-2xl">
            Pick the room&apos;s vibe. Let the decks mix nonstop.
          </p>

          <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Choose the languages, genres, and occasion — from house parties and
            highway road trips to sangeet and garba nights. Two Web Audio decks
            crossfade across IN/OUT cues while CUE01 narrates every move.
          </p>

          <div className="pt-2">
            <Link
              href="/setup"
              className="inline-flex items-center gap-3 rounded-full bg-accent px-8 py-4 text-sm font-bold uppercase tracking-[0.16em] text-[#07080B] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
            >
              Start a Set
              <span aria-hidden="true" className="text-base leading-none">
                →
              </span>
            </Link>
          </div>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between border-t border-border pt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        <span>Deck A // Deck B</span>
        <span>Web Audio Engine</span>
      </footer>
    </div>
  );
}
