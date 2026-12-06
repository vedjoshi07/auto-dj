import Link from "next/link";
import { BRAND } from "@/lib/brand";

export default function HomePage() {
  return (
    <div className="flex min-h-[100svh] flex-col justify-between px-5 py-6 sm:px-10 sm:py-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between border-b border-border pb-4">
        <span className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg">
          {BRAND.wordmark}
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
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-secondary-text">
            Dual-Deck Desi Auto-DJ
          </p>

          <h1 className="font-display text-[clamp(4.25rem,15vw,10rem)] font-extrabold leading-[0.88] tracking-[-0.03em] text-fg">
            {BRAND.wordmark}
          </h1>

          <div className="space-y-2">
            <p className="text-xl font-semibold tracking-tight text-accent sm:text-2xl">
              {BRAND.tagline}
            </p>
            <p className="text-base text-fg/90 sm:text-lg">
              {BRAND.hinglishSubline}
            </p>
            <p className="font-devanagari text-sm text-muted">
              {BRAND.devanagariSubline}
            </p>
          </div>

          <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            {BRAND.description}
          </p>

          <div className="pt-2">
            <Link
              href="/setup"
              className="inline-flex items-center gap-3 rounded-full bg-accent px-8 py-4 text-sm font-bold uppercase tracking-[0.14em] text-[#14080C] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
            >
              Start the party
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
