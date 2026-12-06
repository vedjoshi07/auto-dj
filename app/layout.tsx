import type { Metadata } from "next";
import { Bebas_Neue, Inter } from "next/font/google";
import "./globals.css";

const bebasNeue = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CUE01 — Autonomous Dual-Deck Auto-DJ",
  description:
    "Pick your vibe and let CUE01 spin a continuous, auto-mixed set across two synchronized decks with real-time agent narration.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bebasNeue.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg text-fg font-sans selection:bg-accent selection:text-[#07080B]">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10"
          style={{
            background:
              "radial-gradient(55% 45% at 80% 10%, rgba(0, 240, 255, 0.14), transparent 70%), radial-gradient(45% 40% at 15% 88%, rgba(0, 240, 255, 0.08), transparent 75%)",
          }}
        />
        {children}
      </body>
    </html>
  );
}
