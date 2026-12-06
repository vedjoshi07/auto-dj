"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { MandalaDisc } from "@/components/MandalaDisc";
import { PageTransition } from "@/components/PageTransition";
import { Button } from "@/components/ui/Button";
import { Stagger } from "@/components/ui/Stagger";
import { BRAND } from "@/lib/brand";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Pick the scene",
    desc: "House party, sangeet, garba night, or a late road trip — set the room mood.",
  },
  {
    step: "02",
    title: "Pick the vibe",
    desc: "Multi-select every bhasha and style the room wants, plus the energy arc.",
  },
  {
    step: "03",
    title: "Mehfil mixes it",
    desc: "Two decks crossfade across IN/OUT cues while Mehfil calls every move.",
  },
] as const;

const TEASER_BARS = [
  { h: 28, delay: 0 },
  { h: 52, delay: 90 },
  { h: 78, delay: 180 },
  { h: 42, delay: 240 },
  { h: 88, delay: 60 },
  { h: 64, delay: 310 },
  { h: 94, delay: 140 },
  { h: 50, delay: 210 },
  { h: 72, delay: 40 },
  { h: 36, delay: 270 },
  { h: 82, delay: 110 },
  { h: 48, delay: 190 },
];

export function LandingClient() {
  const howRef = useRef<HTMLElement | null>(null);
  const [howVisible, setHowVisible] = useState(false);

  useEffect(() => {
    const el = howRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHowVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const letters = BRAND.wordmark.split("");

  return (
    <div className="relative flex min-h-[100svh] flex-col justify-between overflow-x-clip px-5 py-6 sm:px-10 sm:py-8">
      <AmbientBackground intensity={3} maxParticles={40} />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between border-b border-border pb-4">
        <span className="font-display text-2xl font-extrabold tracking-[0.06em] text-fg">
          {BRAND.wordmark}
        </span>
        <Link
          href="/sets"
          className="relative py-1 font-mono text-xs uppercase tracking-[0.18em] text-muted transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:origin-left after:scale-x-0 after:bg-gradient-to-r after:from-[#FFB300] after:to-[#FF2E88] after:transition-transform after:duration-200 hover:text-accent hover:after:scale-x-100"
        >
          MY SETS
        </Link>
      </header>

      <PageTransition className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-16 py-10 sm:py-14">
        <section className="relative flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
          <MandalaDisc
            size="hero"
            speed={22}
            className="absolute -right-6 -top-8 -z-0 opacity-75 sm:right-4 sm:top-0"
          />

          <div className="relative z-10 max-w-3xl space-y-6">
            <p className="mehfil-fade-up font-mono text-xs uppercase tracking-[0.22em] text-secondary-text">
              Dual-Deck Desi Auto-DJ
            </p>

            <h1
              aria-label={BRAND.wordmark}
              className="flex font-display text-[clamp(4.25rem,15vw,10rem)] font-extrabold leading-[0.88] tracking-[-0.03em] drop-shadow-[0_0_28px_rgba(255,179,0,0.28)]"
            >
              {letters.map((char, idx) => (
                <span
                  key={`${char}-${idx}`}
                  aria-hidden="true"
                  className="mehfil-fade-up inline-block bg-gradient-to-r from-[#FFB300] via-[#FFD15C] to-[#FF2E88] bg-clip-text text-transparent"
                  style={{ animationDelay: `${idx * 45}ms` }}
                >
                  {char}
                </span>
              ))}
            </h1>

            <Stagger baseDelayMs={180} stepMs={60} className="space-y-3">
              <p className="text-xl font-semibold tracking-tight text-accent sm:text-2xl">
                {BRAND.tagline}
              </p>
              <p className="text-base text-fg/90 sm:text-lg">
                {BRAND.hinglishSubline}
              </p>
              <p className="font-devanagari text-sm text-muted">
                {BRAND.devanagariSubline}
              </p>
              <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                {BRAND.description}
              </p>
            </Stagger>

            <div
              className="mehfil-fade-up pt-2"
              style={{ animationDelay: "420ms" }}
            >
              <Button href="/setup" variant="primary" pulse showArrow className="px-8 py-4 text-sm">
                Start the party
              </Button>
            </div>
          </div>

          {/* Live-looking Mini Visualizer Teaser */}
          <div
            aria-hidden="true"
            className="relative z-10 hidden w-full max-w-xs flex-col gap-3 rounded-2xl border border-border bg-surface/80 p-5 backdrop-blur-md lg:flex"
          >
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              <span className="flex items-center gap-2 text-accent">
                <span className="h-2 w-2 rounded-full bg-accent" />
                Live Mix Preview
              </span>
              <span>126 BPM</span>
            </div>
            <div className="flex h-16 items-end gap-1.5">
              {TEASER_BARS.map((bar, idx) => (
                <span
                  key={idx}
                  className="mehfil-eq-bar flex-1 rounded-full bg-gradient-to-t from-[#FFB300] to-[#FF2E88]"
                  style={{
                    height: `${bar.h}%`,
                    animationDelay: `${bar.delay}ms`,
                  }}
                />
              ))}
            </div>
            <p className="font-mono text-[11px] text-muted">
              Deck A &amp; B crossfade automatically
            </p>
          </div>
        </section>

        {/* How it works strip */}
        <section
          ref={howRef}
          aria-label="How Mehfil works"
          className="grid grid-cols-1 gap-4 border-t border-border pt-8 sm:grid-cols-3"
        >
          {HOW_IT_WORKS.map((item, idx) => (
            <div
              key={item.step}
              className={`rounded-2xl border border-border bg-surface/75 p-5 transition-all duration-500 ${
                howVisible
                  ? "translate-y-0 opacity-100"
                  : "translate-y-4 opacity-0"
              }`}
              style={{ transitionDelay: `${idx * 80}ms` }}
            >
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-secondary-text">
                {item.step}
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-fg">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {item.desc}
              </p>
            </div>
          ))}
        </section>
      </PageTransition>

      <footer className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between border-t border-border pt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        <span>Deck A // Deck B</span>
        <span>Web Audio Engine</span>
      </footer>
    </div>
  );
}
