import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";
import type { ReactElement } from "react";

/**
 * next/og'un varsayılan yazı tipi Türkçe karakterleri (ı, ş, ğ) güvenilir çizmediği için
 * sistemdeki Noto Sans / DejaVu Sans TTF'i çalışma anında fs ile okunur (ağ gerekmez).
 * Üretimde (konteynerde) bu yollar yoksa varsayılan yazı tipine düşer; dağıtımda bir TTF'i
 * imaja koyup SHARE_FONT_REGULAR / SHARE_FONT_BOLD ortam değişkenleriyle gösterin.
 */
const REGULAR = [process.env.SHARE_FONT_REGULAR, "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"];
const BOLD = [process.env.SHARE_FONT_BOLD, "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"];

async function firstFont(paths: (string | undefined)[]): Promise<ArrayBuffer | null> {
  for (const p of paths) {
    if (!p) continue;
    try {
      const b = await readFile(p);
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
    } catch {
      /* sıradaki */
    }
  }
  return null;
}

export async function storyImage(node: ReactElement): Promise<ImageResponse> {
  const [reg, bold] = await Promise.all([firstFont(REGULAR), firstFont(BOLD)]);
  const fonts = [
    ...(reg ? [{ name: "Askida", data: reg, weight: 400 as const, style: "normal" as const }] : []),
    ...(bold ? [{ name: "Askida", data: bold, weight: 700 as const, style: "normal" as const }] : []),
  ];
  return new ImageResponse(node, { width: 1080, height: 1920, fonts, headers: { "Cache-Control": "no-store" } });
}

export function Card({ title, big, lines, footer }: { title: string; big: string; lines: string[]; footer: string }): ReactElement {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 90, background: "#fffaf3", fontFamily: "Askida, sans-serif", color: "#1f1b16" }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 64, fontWeight: 700 }}>
        <div style={{ width: 36, height: 36, borderRadius: 18, background: "#e8590c", marginRight: 20 }} />
        Askıda
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 54, color: "#e8590c", fontWeight: 700 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 150, fontWeight: 700, marginTop: 30, lineHeight: 1.1 }}>{big}</div>
        {lines.map((l, i) => (
          <div key={i} style={{ display: "flex", fontSize: 52, marginTop: 28, color: "#3d362e" }}>{l}</div>
        ))}
      </div>
      <div style={{ display: "flex", fontSize: 40, color: "#6b6258" }}>{footer}</div>
    </div>
  );
}
