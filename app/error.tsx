"use client";

import { AmbientBackground } from "@/components/AmbientBackground";
import { MandalaDisc } from "@/components/MandalaDisc";
import { PageTransition } from "@/components/PageTransition";
import { Button } from "@/components/ui/Button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 text-center">
      <AmbientBackground intensity={1} maxParticles={18} />
      <MandalaDisc
        size="md"
        speed={28}
        className="absolute left-1/2 top-1/2 -z-0 -translate-x-1/2 -translate-y-1/2 opacity-40"
      />

      <PageTransition className="relative z-10 max-w-lg space-y-5">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-secondary-text">
          Deck Glitch
        </p>
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-fg sm:text-6xl">
          Kuch gadbad ho gayi
        </h1>
        <p className="text-sm text-muted sm:text-base">
          Mix thoda ruk gaya — ek baar retry karo ya home wapas jao.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button variant="primary" onClick={reset}>
            Try Again
          </Button>
          <Button href="/" variant="secondary">
            Back Home
          </Button>
        </div>
      </PageTransition>
    </div>
  );
}
