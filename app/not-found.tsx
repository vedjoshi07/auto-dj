import { AmbientBackground } from "@/components/AmbientBackground";
import { MandalaDisc } from "@/components/MandalaDisc";
import { PageTransition } from "@/components/PageTransition";
import { Button } from "@/components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 text-center">
      <AmbientBackground intensity={2} maxParticles={24} />
      <MandalaDisc
        size="hero"
        speed={26}
        className="absolute left-1/2 top-1/2 -z-0 -translate-x-1/2 -translate-y-1/2 opacity-50"
      />

      <PageTransition className="relative z-10 max-w-lg space-y-5">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-secondary-text">
          404 // Crate Empty
        </p>
        <h1 className="font-display text-5xl font-extrabold tracking-tight bg-gradient-to-r from-[#FFF4E6] via-[#FFD15C] to-[#FFB300] bg-clip-text text-transparent sm:text-7xl">
          Yeh track nahi mila
        </h1>
        <p className="text-sm text-muted sm:text-base">
          Lagta hai yeh page deck pe nahi hai. Chalo wapas main floor pe.
        </p>
        <div className="pt-2">
          <Button href="/" variant="primary" showArrow pulse>
            Back to Mehfil
          </Button>
        </div>
      </PageTransition>
    </div>
  );
}
