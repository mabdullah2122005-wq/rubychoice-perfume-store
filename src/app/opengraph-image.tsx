import { ImageResponse } from "next/og";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";

// Default social-share card (WhatsApp, Facebook, X…) for every page that
// doesn't set its own image. Generated once at build time.
export const alt = `${site.name} — bras, lingerie & nightwear online in Pakistan`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const chips = ["Cash on Delivery", `${site.exchangeDays}-day size exchange`, `Free delivery over ${formatPrice(site.freeShippingThresholdCents)}`];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #fffaf9 0%, #fbe3e6 55%, #f4c9cf 100%)",
          color: "#2b1d24",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 40, letterSpacing: 12, fontWeight: 700, color: "#2b1d24" }}>
            {site.name.toUpperCase()}
          </div>
          <div style={{ marginTop: 6, fontSize: 20, letterSpacing: 8, color: "#a3173a" }}>
            LINGERIE · PAKISTAN
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, maxWidth: 900 }}>
            Bras & lingerie that fit.
          </div>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, color: "#a3173a" }}>
            Delivered across Pakistan.
          </div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {chips.map((c) => (
            <div
              key={c}
              style={{
                display: "flex",
                padding: "12px 24px",
                borderRadius: 999,
                background: "#ffffff",
                border: "2px solid #efdfe0",
                fontSize: 26,
                color: "#2b1d24",
              }}
            >
              {c}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
