import { AmbientBackground } from "@/components/AmbientBackground";
import { CueInspector } from "@/components/CueInspector";
import { Button } from "@/components/ui/Button";

export default function AdminCuesPage() {
  if (process.env.NODE_ENV !== "development") {
    return (
      <div className="relative flex min-h-[100svh] flex-col items-center justify-center gap-5 px-5 text-center">
        <AmbientBackground intensity={1} maxParticles={16} />
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-secondary-text">
          Dev Only
        </p>
        <h1 className="font-display text-4xl font-extrabold text-fg">
          Cue Inspector is disabled in production
        </h1>
        <Button href="/" variant="primary" showArrow>
          Wapas Home
        </Button>
      </div>
    );
  }

  return <CueInspector />;
}
