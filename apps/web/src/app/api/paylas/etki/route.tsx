import { api } from "@/lib/api";
import { Card, storyImage } from "@/lib/shareImage";
import type { PublicStats } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let stats: PublicStats | null = null;
  try {
    stats = await api<PublicStats>("/public/stats");
  } catch {
    /* aşağıda boş durum */
  }
  const nf = new Intl.NumberFormat("tr-TR");
  const has = stats && stats.donatedUnits > 0;
  return storyImage(
    <Card
      title="Askıda etkisi"
      big={has ? nf.format(stats!.usedUnits) : "—"}
      lines={has ? [`askı ihtiyaç sahibine ulaştı`, `${nf.format(stats!.donatedUnits)} askı bırakıldı`, `${nf.format(stats!.businessCount)} işletme`] : ["Henüz veri yok"]}
      footer="askida.app · Askıda ekmek geleneği, artık dijital"
    />,
  );
}
