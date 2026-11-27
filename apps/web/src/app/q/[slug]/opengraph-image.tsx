import { ImageResponse } from "next/og";
import { CATEGORY_LABELS, totalAvailable, type BusinessSummary } from "@askida/shared";
import { api } from "@/lib/api";

export const alt = "Askıda bağış noktası";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await api<BusinessSummary>(`/q/${encodeURIComponent(slug)}`).catch(() => null);
  const name = b?.name ?? "Askıda";
  const sub = b ? `${CATEGORY_LABELS[b.category]} · ${b.district ?? ""}`.replace(/ · $/, "") : "Askıya bırak, ihtiyacı olana ulaşsın";
  const count = b ? totalAvailable(b) : null;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#fffaf3", color: "#1f1b16" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 40, fontWeight: 700 }}>
          <div style={{ width: 32, height: 32, borderRadius: 16, background: "#e8590c", marginRight: 16 }} />
          Askıda
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, color: "#c2410c", fontWeight: 700, display: "flex" }}>{sub}</div>
          <div style={{ marginTop: 12, fontSize: 76, fontWeight: 700, lineHeight: 1.1, display: "flex" }}>{name}</div>
          {count !== null && (
            <div style={{ marginTop: 28, fontSize: 36, color: "#2f9e44", fontWeight: 700, display: "flex" }}>
              Şu an askıda: {count}
            </div>
          )}
        </div>
        <div style={{ fontSize: 30, color: "#4a443d", display: "flex" }}>Sen de bir porsiyon ya da ürün askıya bırak.</div>
      </div>
    ),
    size,
  );
}
