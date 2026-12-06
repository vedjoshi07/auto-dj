import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";

export const alt = `${BRAND.name} — ${BRAND.tagline}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          backgroundColor: "#14080C",
          backgroundImage:
            "radial-gradient(circle at 82% 18%, rgba(255, 179, 0, 0.24), transparent 52%), radial-gradient(circle at 18% 82%, rgba(255, 46, 136, 0.18), transparent 50%)",
          color: "#FFF4E6",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: 20,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "#B9A28F",
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              backgroundColor: "#FF2E88",
            }}
          />
          <span>Dual-Deck Auto-DJ</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: 164,
              fontWeight: 800,
              lineHeight: 0.9,
              letterSpacing: "-0.04em",
              color: "#FFF4E6",
            }}
          >
            {BRAND.wordmark}
          </div>
          <div
            style={{
              fontSize: 38,
              fontWeight: 700,
              color: "#FFB300",
            }}
          >
            {BRAND.tagline}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255, 244, 230, 0.16)",
            paddingTop: "24px",
            fontSize: 20,
            color: "#B9A28F",
          }}
        >
          <span>Deck A // Deck B</span>
          <span style={{ color: "#FFB300" }}>Start the party</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
