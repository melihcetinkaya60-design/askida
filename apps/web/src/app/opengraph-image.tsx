import { ImageResponse } from "next/og";

export const alt = "Askıda — Gıda ve giyimde dijital sosyal yardım";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#fffaf3", color: "#1f1b16" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 48, fontWeight: 700 }}>
          <div style={{ width: 40, height: 40, borderRadius: 20, background: "#e8590c", marginRight: 20 }} />
          Askıda
        </div>
        <div style={{ marginTop: 40, fontSize: 68, fontWeight: 700, lineHeight: 1.15, display: "flex" }}>
          Bağış yapmak kolay, yardım almak onurlu.
        </div>
        <div style={{ marginTop: 32, fontSize: 32, color: "#4a443d", display: "flex" }}>
          Askıda ekmek geleneği, artık dijital.
        </div>
      </div>
    ),
    size,
  );
}
